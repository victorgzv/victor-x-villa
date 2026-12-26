import type { APIRoute } from 'astro';
import { authEnv } from '../../../lib/auth/env.ts';
import { json, requireUser } from '../../../lib/auth/http.ts';
import { googleOAuthConfigured } from '../../../lib/auth/google.ts';
import { plannerEnv } from '../../../lib/planner/env.ts';

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  const session = await requireUser(cookies);
  return json({
    user: session?.publicUser ?? null,
    features: {
      googleConfigured: googleOAuthConfigured(),
      emailConfigured: authEnv.emailConfigured(),
      stripeConfigured: Boolean(plannerEnv.stripeSecretKey()),
      previewMode:
        !plannerEnv.stripeSecretKey() ||
        !authEnv.emailConfigured() ||
        !googleOAuthConfigured(),
      advisoryUrl: authEnv.advisoryBookingUrl() || null,
    },
  });
};
