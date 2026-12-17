import type { APIRoute } from 'astro';
import { createGuide } from '../../../lib/auth/guides.ts';
import { requireUser, json } from '../../../lib/auth/http.ts';
import { createOneTimeGuideToken } from '../../../lib/auth/tokens.ts';
import { generateWithAi } from '../../../lib/planner/aiGenerate.ts';
import { plannerEnv } from '../../../lib/planner/env.ts';
import { buildFullItinerary } from '../../../lib/planner/generate.ts';
import { parseTripAnswers } from '../../../lib/planner/validate.ts';
import type { TripAnswers } from '../../../lib/planner/types.ts';
import { guideReadyEmailHtml, siteOrigin } from '../../../lib/email/templates.ts';
import { sendTransactionalEmail } from '../../../lib/email/send.ts';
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
  const openaiConfigured = Boolean(plannerEnv.openaiApiKey());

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
      const fromMeta = answersFromMetadata(checkout.metadata);
      try {
        answers = fromMeta || parseTripAnswers(body.answers);
      } catch {
        return json({ error: 'No hay datos del viaje asociados al pago.' }, 400);
      }
      previewMode = false;
    }
  }

  const itinerary = openaiConfigured
    ? await generateWithAi(answers, sessionId)
    : buildFullItinerary(
        answers,
        previewMode ? 'preview' : 'deterministic',
        sessionId,
      );

  const guide = await createGuide({
    userId: session.user.id,
    sessionId,
    answers,
    itinerary: {
      ...itinerary,
      source: openaiConfigured
        ? itinerary.source
        : previewMode
          ? 'preview'
          : 'deterministic',
    },
    previewMode,
  });

  const oneTime = await createOneTimeGuideToken(guide.id, session.user.id);
  const magicUrl = `${siteOrigin()}/guia/${guide.id}/?token=${encodeURIComponent(oneTime.token)}`;
  const mail = guideReadyEmailHtml({
    name: session.user.name,
    guideTitle: guide.title,
    magicUrl,
  });
  const sent = await sendTransactionalEmail({
    to: session.user.email,
    subject: mail.subject,
    html: mail.html,
    kind: 'guide-ready',
    meta: { guideId: guide.id, magicUrl },
  });

  return json({
    guideId: guide.id,
    guideUrl: `/guia/${guide.id}/`,
    magicUrl,
    emailPreviewId: sent.ok ? sent.email.id : null,
    emailPreviewMode: sent.ok ? sent.previewMode : true,
    itinerary: guide.itinerary,
    previewMode,
    sessionId,
  });
};
