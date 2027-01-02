import type { APIRoute } from 'astro';
import Stripe from 'stripe';
import { getUserById } from '../../../lib/auth/users.ts';
import { json } from '../../../lib/auth/http.ts';
import { plannerEnv } from '../../../lib/planner/env.ts';
import { parseTripAnswers } from '../../../lib/planner/validate.ts';
import { fulfillPaidGuide } from '../../../lib/planner/fulfill.ts';
import type { TripAnswers } from '../../../lib/planner/types.ts';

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

/**
 * Stripe webhook: checkout.session.completed → create guide (idempotent by session id).
 * Configure endpoint: POST /api/planner/webhook with STRIPE_WEBHOOK_SECRET.
 */
export const POST: APIRoute = async ({ request }) => {
  const secret = plannerEnv.stripeSecretKey();
  const webhookSecret = plannerEnv.stripeWebhookSecret();
  if (!secret || !webhookSecret) {
    return json(
      { error: 'Webhook no configurado (faltan STRIPE_SECRET_KEY o STRIPE_WEBHOOK_SECRET).' },
      503,
    );
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return json({ error: 'Falta firma de Stripe.' }, 400);
  }

  const stripe = new Stripe(secret);
  const rawBody = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('[planner/webhook] signature', err);
    return json({ error: 'Firma de webhook no válida.' }, 400);
  }

  if (event.type !== 'checkout.session.completed') {
    return json({ received: true, ignored: event.type });
  }

  const checkout = event.data.object as Stripe.Checkout.Session;
  if (checkout.payment_status !== 'paid' && checkout.payment_status !== 'no_payment_required') {
    return json({ received: true, skipped: 'not_paid' });
  }

  const userId = checkout.metadata?.userId;
  if (!userId) {
    console.error('[planner/webhook] missing userId metadata', checkout.id);
    return json({ error: 'Falta userId en metadata.' }, 400);
  }

  const user = await getUserById(userId);
  if (!user) {
    console.error('[planner/webhook] user not found', userId);
    return json({ error: 'Usuario no encontrado.' }, 404);
  }

  const answers = answersFromMetadata(checkout.metadata);
  if (!answers) {
    return json({ error: 'Metadata del viaje incompleta.' }, 400);
  }

  try {
    const result = await fulfillPaidGuide({
      user,
      sessionId: checkout.id,
      answers,
      previewMode: false,
      sendEmail: true,
    });
    return json({
      received: true,
      guideId: result.guide.id,
      reused: result.reused,
    });
  } catch (err) {
    console.error('[planner/webhook] fulfill', err);
    return json({ error: 'No se pudo crear la guía.' }, 500);
  }
};
