import type { APIRoute } from 'astro';
import Stripe from 'stripe';
import { generateWithAi } from '../../../lib/planner/aiGenerate.ts';
import { plannerEnv } from '../../../lib/planner/env.ts';
import { buildFullItinerary } from '../../../lib/planner/generate.ts';
import { parseTripAnswers } from '../../../lib/planner/validate.ts';
import type { TripAnswers } from '../../../lib/planner/types.ts';

export const prerender = false;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function answersFromMetadata(meta: Stripe.Metadata | null): TripAnswers | null {
  if (!meta?.duration || !meta.companion || !meta.budget || !meta.pace) {
    return null;
  }
  try {
    return parseTripAnswers({
      mode: meta.mode === 'thailand' ? 'thailand' : 'bangkok',
      duration: meta.duration,
      month: meta.month || 'Aún no lo sé',
      companion: meta.companion,
      budget: meta.budget,
      pace: meta.pace,
      stayArea: meta.stayArea || 'unknown',
      returnFrom: meta.returnFrom === 'other' ? 'other' : 'bangkok',
      returnCity: meta.returnCity || '',
      interests: meta.interests ? meta.interests.split(',').filter(Boolean) : [],
      note: meta.note || '',
    });
  } catch {
    return null;
  }
}

export const POST: APIRoute = async ({ request }) => {
  let body: { sessionId?: string; answers?: unknown; preview?: boolean };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo no válido.' }, 400);
  }

  const secret = plannerEnv.stripeSecretKey();
  const previewRequested = Boolean(body.preview);
  const openaiConfigured = Boolean(plannerEnv.openaiApiKey());

  if (!secret) {
    if (!previewRequested && !body.sessionId?.startsWith('preview_')) {
      return json(
        {
          error: 'Stripe no configurado. Usa el modo vista previa.',
          code: 'STRIPE_NOT_CONFIGURED',
          previewMode: true,
        },
        503,
      );
    }

    let answers: TripAnswers;
    try {
      answers = parseTripAnswers(body.answers);
    } catch {
      return json({ error: 'Respuestas del cuestionario no válidas.' }, 400);
    }

    const sessionId = body.sessionId?.startsWith('preview_')
      ? body.sessionId
      : `preview_${crypto.randomUUID()}`;

    const itinerary = openaiConfigured
      ? await generateWithAi(answers, sessionId)
      : buildFullItinerary(answers, 'preview', sessionId);

    return json({
      itinerary: {
        ...itinerary,
        source: openaiConfigured ? itinerary.source : 'preview',
      },
      previewMode: true,
      sessionId,
    });
  }

  const sessionId = body.sessionId;
  if (!sessionId || typeof sessionId !== 'string') {
    return json({ error: 'Falta session_id de Stripe.' }, 400);
  }

  const stripe = new Stripe(secret);
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (err) {
    console.error('[planner/unlock] retrieve', err);
    return json({ error: 'Sesión de pago no encontrada.' }, 404);
  }

  if (session.payment_status !== 'paid') {
    return json(
      {
        error: 'El pago aún no está confirmado.',
        code: 'NOT_PAID',
        payment_status: session.payment_status,
      },
      402,
    );
  }

  const answers =
    answersFromMetadata(session.metadata) ||
    (body.answers ? parseTripAnswers(body.answers) : null);

  if (!answers) {
    return json({ error: 'No hay datos del viaje asociados al pago.' }, 400);
  }

  const itinerary = openaiConfigured
    ? await generateWithAi(answers, sessionId)
    : buildFullItinerary(answers, 'deterministic', sessionId);

  return json({ itinerary, previewMode: false, sessionId });
};
