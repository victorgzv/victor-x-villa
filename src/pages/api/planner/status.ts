import type { APIRoute } from 'astro';
import { plannerEnv } from '../../../lib/planner/env.ts';
import type { PlannerStatus } from '../../../lib/planner/types.ts';

export const prerender = false;

export const GET: APIRoute = async () => {
  const stripeConfigured = Boolean(plannerEnv.stripeSecretKey());
  const openaiConfigured = Boolean(plannerEnv.openaiApiKey());
  const body: PlannerStatus = {
    stripeConfigured,
    openaiConfigured,
    previewMode: !stripeConfigured,
    model: plannerEnv.plannerAiModel(),
  };
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
};
