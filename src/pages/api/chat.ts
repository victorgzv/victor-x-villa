import type { APIRoute } from 'astro';
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  type UIMessage,
} from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { agentEnv } from '../../agent/env.ts';
import { AI_PLANNER_ENABLED } from '../../config/features.ts';
import { getSystemPrompt } from '../../agent/prompt.ts';
import { getAgentTools } from '../../agent/tools/index.ts';
import { formatRagForPrompt, retrieveContext } from '../../agent/rag.ts';
import {
  checkAndIncrementRateLimit,
  clientIpFromRequest,
} from '../../agent/rateLimit.ts';
import {
  friendlyOpenAiErrorEs,
  logOpenAiError,
} from '../../agent/openaiErrors.ts';

export const prerender = false;

const MISSING_KEY_ES =
  'El planificador no está configurado todavía (falta OPENAI_API_KEY en el servidor). Mientras tanto, echa un vistazo a las guías de Explora Bangkok.';

function jsonError(message: string, status: number, extra: Record<string, unknown> = {}) {
  return new Response(JSON.stringify({ error: message, ...extra }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export const POST: APIRoute = async ({ request }) => {
  if (!AI_PLANNER_ENABLED) {
    return jsonError('El planificador no está disponible por ahora.', 404);
  }

  if (request.method !== 'POST') {
    return jsonError('Método no permitido', 405);
  }

  const apiKey = agentEnv.openaiApiKey();
  if (!apiKey) {
    return jsonError(MISSING_KEY_ES, 503, { code: 'MISSING_API_KEY' });
  }

  const MAX_MESSAGE_CHARS = 2000;

  let body: {
    messages?: UIMessage[];
    id?: string;
    sessionId?: string;
    /** Honeypot field — must be empty. */
    website?: string;
  };

  try {
    body = await request.json();
  } catch {
    return jsonError('Cuerpo de la petición no válido.', 400);
  }

  if (typeof body.website === 'string' && body.website.trim() !== '') {
    // Soft-fail spam: look successful to bots, do nothing expensive.
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }

  const messages = body.messages ?? [];
  if (!Array.isArray(messages) || messages.length === 0) {
    return jsonError('Faltan mensajes en la petición.', 400);
  }

  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const lastUserText =
    lastUser?.parts
      ?.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
      .map((p) => p.text)
      .join('\n') ?? '';

  if (!lastUserText.trim()) {
    return jsonError('Escribe una pregunta antes de enviar.', 400);
  }
  if (lastUserText.length > MAX_MESSAGE_CHARS) {
    return jsonError('El mensaje es demasiado largo (máximo 2000 caracteres).', 400);
  }

  const sessionId =
    body.sessionId ||
    body.id ||
    request.headers.get('x-session-id') ||
    'anonymous';

  const ip = clientIpFromRequest(request);
  const limit = await checkAndIncrementRateLimit({ sessionId, ip });
  if (!limit.allowed) {
    return jsonError(limit.message ?? 'Límite alcanzado.', 429, {
      code: 'RATE_LIMIT',
      reason: limit.reason,
      sessionRemaining: limit.sessionRemaining,
      ipRemaining: limit.ipRemaining,
    });
  }

  const rag = await retrieveContext(lastUserText, { locale: 'es', matchCount: 4 });
  const system = getSystemPrompt('es') + formatRagForPrompt(rag.chunks);

  const openai = createOpenAI({
    apiKey,
    baseURL: agentEnv.openaiBaseUrl(),
  });

  const tools = getAgentTools();

  try {
    const result = streamText({
      model: openai('gpt-4o-mini'),
      system,
      messages: await convertToModelMessages(messages),
      maxOutputTokens: agentEnv.maxOutputTokens(),
      ...(tools
        ? {
            tools,
            // Allow tool call(s) + final text reply.
            stopWhen: stepCountIs(4),
          }
        : {}),
      onError: ({ error }) => {
        // Logs status/code/type/message only — never the API key.
        logOpenAiError(error, 'streamText.onError');
      },
    });

    // AI SDK 7: `onError` on the UI stream is the message mapper (docs formerly: getErrorMessage).
    const mapStreamError = (error: unknown) => {
      logOpenAiError(error, 'toUIMessageStreamResponse.onError');
      return friendlyOpenAiErrorEs(error);
    };

    return result.toUIMessageStreamResponse({
      onError: mapStreamError,
      headers: {
        'Cache-Control': 'no-store',
        'X-Session-Remaining': String(limit.sessionRemaining),
        'X-Ip-Remaining': String(limit.ipRemaining),
        'Transfer-Encoding': 'chunked',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    const category = logOpenAiError(err, 'POST catch');
    return jsonError(friendlyOpenAiErrorEs(err), 500, {
      code: 'STREAM_ERROR',
      category,
    });
  }
};

export const GET: APIRoute = async () =>
  AI_PLANNER_ENABLED
    ? jsonError('Usa POST en /api/chat con el cuerpo de useChat.', 405)
    : jsonError('El planificador no está disponible por ahora.', 404);
