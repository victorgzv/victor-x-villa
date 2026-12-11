import { APICallError, NoSuchModelError } from 'ai';

export type OpenAiErrorCategory =
  | 'invalid_key'
  | 'quota'
  | 'rate_limit'
  | 'model_not_found'
  | 'other';

const MESSAGES_ES: Record<OpenAiErrorCategory, string> = {
  invalid_key:
    'La clave de OpenAI no es válida o no está autorizada. Revisa OPENAI_API_KEY en Netlify (Deploy Previews).',
  quota:
    'La cuenta de OpenAI no tiene crédito o ha superado la cuota. Revisa facturación y límites en OpenAI.',
  rate_limit:
    'OpenAI está limitando las peticiones ahora mismo. Espera un momento e inténtalo de nuevo.',
  model_not_found:
    'El modelo configurado no está disponible (gpt-4o-mini). Comprueba el acceso al modelo en OpenAI.',
  other:
    'Ha habido un problema al generar la respuesta con OpenAI. Inténtalo de nuevo en un momento.',
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function nestedError(data: unknown): Record<string, unknown> | null {
  const root = asRecord(data);
  if (!root) return null;
  const err = asRecord(root.error) ?? root;
  return err;
}

function readString(...values: unknown[]): string | undefined {
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) return v;
  }
  return undefined;
}

/** Dig status / code / type / message from APICallError (and wrapped causes). Never touch secrets. */
export function inspectProviderError(error: unknown): {
  statusCode?: number;
  code?: string;
  type?: string;
  message: string;
  category: OpenAiErrorCategory;
} {
  const stack: unknown[] = [];
  let cur: unknown = error;
  for (let i = 0; i < 6 && cur; i++) {
    stack.push(cur);
    const rec = asRecord(cur);
    cur = rec?.cause;
  }

  let statusCode: number | undefined;
  let code: string | undefined;
  let type: string | undefined;
  let message = 'Unknown error';

  for (const item of stack) {
    if (APICallError.isInstance(item)) {
      statusCode ??= item.statusCode;
      const nested = nestedError(item.data) ?? nestedError(safeJson(item.responseBody));
      code ??= readString(nested?.code, asRecord(item.data)?.code);
      type ??= readString(nested?.type, asRecord(item.data)?.type);
      message = readString(nested?.message, item.message) ?? message;
    } else if (item instanceof Error) {
      message = item.message || message;
    } else if (typeof item === 'string') {
      message = item;
    }

    const rec = asRecord(item);
    if (rec) {
      statusCode ??= typeof rec.statusCode === 'number' ? rec.statusCode : undefined;
      statusCode ??= typeof rec.status === 'number' ? rec.status : undefined;
      const nested = nestedError(rec.data) ?? nestedError(rec);
      code ??= readString(nested?.code, rec.code);
      type ??= readString(nested?.type, rec.type);
      message = readString(nested?.message, rec.message) ?? message;
    }
  }

  if (NoSuchModelError.isInstance(error)) {
    return {
      statusCode,
      code: code ?? 'model_not_found',
      type,
      message: error.message,
      category: 'model_not_found',
    };
  }

  const hay = `${code ?? ''} ${type ?? ''} ${message}`.toLowerCase();

  let category: OpenAiErrorCategory = 'other';
  if (
    statusCode === 401 ||
    code === 'invalid_api_key' ||
    hay.includes('incorrect api key') ||
    hay.includes('invalid api key') ||
    hay.includes('unauthorized')
  ) {
    category = 'invalid_key';
  } else if (
    code === 'insufficient_quota' ||
    code === 'credit_balance_exhausted' ||
    type === 'insufficient_quota' ||
    hay.includes('insufficient_quota') ||
    hay.includes('credit_balance_exhausted') ||
    hay.includes('no credits remaining') ||
    hay.includes('exceeded your current quota')
  ) {
    category = 'quota';
  } else if (
    statusCode === 429 ||
    code === 'rate_limit_exceeded' ||
    hay.includes('rate limit') ||
    hay.includes('too many requests')
  ) {
    category = 'rate_limit';
  } else if (
    statusCode === 404 ||
    code === 'model_not_found' ||
    (hay.includes('model') && hay.includes('not found')) ||
    (hay.includes('does not exist') && hay.includes('model'))
  ) {
    category = 'model_not_found';
  }

  return { statusCode, code, type, message, category };
}

function safeJson(body: string | undefined): unknown {
  if (!body) return null;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export function friendlyOpenAiErrorEs(error: unknown): string {
  const { category } = inspectProviderError(error);
  return MESSAGES_ES[category];
}

/** Log safe fields only — never API keys or Authorization headers. */
export function logOpenAiError(error: unknown, where: string): OpenAiErrorCategory {
  const info = inspectProviderError(error);
  // Single-line JSON so Netlify function logs capture the fields reliably.
  console.error(
    `[api/chat] ${where} ${JSON.stringify({
      category: info.category,
      statusCode: info.statusCode ?? null,
      code: info.code ?? null,
      type: info.type ?? null,
      message: info.message,
      name: error instanceof Error ? error.name : typeof error,
    })}`,
  );
  return info.category;
}
