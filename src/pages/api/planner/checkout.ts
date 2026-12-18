import type { APIRoute } from 'astro';
import Stripe from 'stripe';
import {
  PLANNER_CURRENCY,
  PLANNER_PRICE_CENTS,
  daysFromDuration,
  productNameFor,
} from '../../../lib/planner/constants.ts';
import { plannerEnv } from '../../../lib/planner/env.ts';
import { parseTripAnswers } from '../../../lib/planner/validate.ts';
import { checkAbuseLimit, clientIp } from '../../../lib/auth/abuse.ts';
import { json, requireUser } from '../../../lib/auth/http.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  const abuse = await checkAbuseLimit({
    bucket: 'checkout',
    id: clientIp(request),
    limit: 15,
    windowMs: 60 * 60 * 1000,
    message: 'Demasiados intentos de pago. Espera un rato e inténtalo de nuevo.',
  });
  if (!abuse.allowed) {
    return json({ error: abuse.message, code: 'RATE_LIMIT' }, 429);
  }

  const session = await requireUser(cookies);
  if (!session) {
    return json(
      {
        error: 'Inicia sesión o crea una cuenta antes de pagar.',
        code: 'AUTH_REQUIRED',
      },
      401,
    );
  }

  const secret = plannerEnv.stripeSecretKey();
  if (!secret) {
    return json(
      {
        error: 'Stripe no está configurado.',
        code: 'STRIPE_NOT_CONFIGURED',
        previewMode: true,
      },
      503,
    );
  }

  let body: { answers?: unknown; successPath?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo no válido.' }, 400);
  }

  let answers;
  try {
    answers = parseTripAnswers(body.answers);
  } catch {
    return json({ error: 'Respuestas del cuestionario no válidas.' }, 400);
  }

  const site = plannerEnv.siteUrl().replace(/\/$/, '');
  const successPath = body.successPath || '/planificador/';
  const days = daysFromDuration(answers.mode, answers.duration);
  const stripe = new Stripe(secret);

  try {
    const checkout = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: session.user.email,
      success_url: `${site}${successPath}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}${successPath}?cancelled=1`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: PLANNER_CURRENCY,
            unit_amount: PLANNER_PRICE_CENTS,
            product_data: {
              name: productNameFor(answers.mode),
              description:
                answers.mode === 'bangkok'
                  ? `Itinerario de Bangkok · ${days} días`
                  : `Itinerario de Tailandia · ${days} días`,
            },
          },
        },
      ],
      metadata: {
        product: 'explora-bangkok-planner',
        userId: session.user.id,
        mode: answers.mode,
        duration: answers.duration,
        days: String(days),
        companion: answers.companion,
        budget: answers.budget,
        pace: answers.pace,
        stayArea: answers.stayArea,
        returnFrom: answers.returnFrom,
        returnCity: answers.returnCity.slice(0, 80),
        month: answers.month.slice(0, 40),
        interests: answers.interests.join(',').slice(0, 400),
        experience: answers.experience,
        note: answers.note.slice(0, 200),
      },
    });

    if (!checkout.url) {
      return json({ error: 'Stripe no devolvió URL de pago.' }, 502);
    }

    return json({ url: checkout.url, sessionId: checkout.id });
  } catch (err) {
    console.error('[planner/checkout]', err);
    return json({ error: 'No se pudo crear la sesión de pago.' }, 502);
  }
};
