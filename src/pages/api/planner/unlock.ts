import type { APIRoute } from 'astro';
import { checkAbuseLimit, clientIp } from '../../../lib/auth/abuse.ts';
import { requireUser, json } from '../../../lib/auth/http.ts';
import { plannerEnv } from '../../../lib/planner/env.ts';
import { fulfillPaidGuide } from '../../../lib/planner/fulfill.ts';
import { parseTripAnswers } from '../../../lib/planner/validate.ts';
import type { TripAnswers } from '../../../lib/planner/types.ts';
import Stripe from 'stripe';

export const prerender = false;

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

export const POST: APIRoute = async ({ request, cookies }) => {
  const abuse = await checkAbuseLimit({
    bucket: 'unlock',
    id: clientIp(request),
    limit: 20,
    windowMs: 60 * 60 * 1000,
    message: 'Demasiados intentos de desbloqueo. Espera un rato e inténtalo de nuevo.',
  });
  if (!abuse.allowed) {
    return json({ error: abuse.message, code: 'RATE_LIMIT' }, 429);
  }

  const session = await requireUser(cookies);
  if (!session) {
    return json(
      {
        error: 'Debes iniciar sesión antes de desbloquear tu guía.',
        code: 'AUTH_REQUIRED',
      },
      401,
    );
  }

  let body: { sessionId?: string; answers?: unknown; preview?: boolean };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo no válido.' }, 400);
  }

  const secret = plannerEnv.stripeSecretKey();
  const previewRequested = Boolean(body.preview);

  let answers: TripAnswers;
  let sessionId: string;
  let previewMode = false;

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
    try {
      answers = parseTripAnswers(body.answers);
    } catch {
      return json({ error: 'Respuestas del cuestionario no válidas.' }, 400);
    }
    sessionId = body.sessionId?.startsWith('preview_')
      ? body.sessionId
      : `preview_${crypto.randomUUID()}`;
    previewMode = true;
  } else {
    sessionId = body.sessionId || '';
    if (!sessionId) return json({ error: 'Falta session_id de Stripe.' }, 400);

    if (sessionId.startsWith('preview_') && previewRequested) {
      try {
        answers = parseTripAnswers(body.answers);
      } catch {
        return json({ error: 'Respuestas del cuestionario no válidas.' }, 400);
      }
      previewMode = true;
    } else {
      const stripe = new Stripe(secret);
      let checkout: Stripe.Checkout.Session;
      try {
        checkout = await stripe.checkout.sessions.retrieve(sessionId);
      } catch (err) {
        console.error('[planner/unlock] retrieve', err);
        return json({ error: 'Sesión de pago no encontrada.' }, 404);
      }
      if (checkout.payment_status !== 'paid') {
        return json(
          {
            error: 'El pago aún no está confirmado.',
            code: 'NOT_PAID',
            payment_status: checkout.payment_status,
          },
          402,
        );
      }
      // Ensure Checkout session belongs to this user when metadata is present.
      if (
        checkout.metadata?.userId &&
        checkout.metadata.userId !== session.user.id
      ) {
        return json(
          {
            error: 'Este pago pertenece a otra cuenta. Entra con el email del checkout.',
            code: 'SESSION_USER_MISMATCH',
          },
          403,
        );
      }
      const fromMeta = answersFromMetadata(checkout.metadata);
      try {
        answers = fromMeta || parseTripAnswers(body.answers);
      } catch {
        return json({ error: 'No hay datos del viaje asociados al pago.' }, 400);
      }
      previewMode = false;
    }
  }

  const result = await fulfillPaidGuide({
    user: session.user,
    sessionId,
    answers,
    previewMode,
    sendEmail: true,
  });

  return json({
    guideId: result.guide.id,
    guideUrl: `/guia/${result.guide.id}/`,
    magicUrl: result.magicUrl,
    emailPreviewId: result.emailPreviewId,
    emailPreviewMode: result.emailPreviewMode,
    itinerary: result.guide.itinerary,
    previewMode: result.previewMode,
    sessionId,
    reused: result.reused,
  });
};
