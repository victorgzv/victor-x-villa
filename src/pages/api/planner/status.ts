import type { APIRoute } from 'astro';
import { authEnv } from '../../../lib/auth/env.ts';
import { googleOAuthConfigured } from '../../../lib/auth/google.ts';
import { requireUser, json } from '../../../lib/auth/http.ts';
import { plannerEnv } from '../../../lib/planner/env.ts';
import type { PlannerStatus } from '../../../lib/planner/types.ts';

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  const stripeConfigured = Boolean(plannerEnv.stripeSecretKey());
  const openaiConfigured = Boolean(plannerEnv.openaiApiKey());
  const session = await requireUser(cookies);
  const body: PlannerStatus & {
    authenticated: boolean;
    user: { id: string; email: string; name: string } | null;
    googleConfigured: boolean;
    emailConfigured: boolean;
  } = {
    stripeConfigured,
    openaiConfigured,
    previewMode: !stripeConfigured,
    model: plannerEnv.plannerAiModel(),
    authenticated: Boolean(session),
    user: session
      ? {
          id: session.publicUser.id,
          email: session.publicUser.email,
          name: session.publicUser.name,
        }
      : null,
    googleConfigured: googleOAuthConfigured(),
    emailConfigured: authEnv.emailConfigured(),
  };
  return json(body);
};
