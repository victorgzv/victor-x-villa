import { DEFAULT_PLANNER_MODEL } from './constants.ts';
import { readEnv } from '../envRead.ts';

export const plannerEnv = {
  stripeSecretKey: () => readEnv('STRIPE_SECRET_KEY'),
  stripeWebhookSecret: () => readEnv('STRIPE_WEBHOOK_SECRET'),
  openaiApiKey: () => readEnv('OPENAI_API_KEY'),
  openaiBaseUrl: () => readEnv('OPENAI_BASE_URL'),
  plannerAiModel: () => readEnv('PLANNER_AI_MODEL') || DEFAULT_PLANNER_MODEL,
  siteUrl: () =>
    readEnv('SITE_URL') ||
    readEnv('URL') ||
    readEnv('DEPLOY_PRIME_URL') ||
    readEnv('PUBLIC_SITE_URL') ||
    'http://localhost:4321',
};
