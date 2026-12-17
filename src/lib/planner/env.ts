import { DEFAULT_PLANNER_MODEL } from './constants.ts';

function read(name: string): string | undefined {
  const fromProcess =
    typeof process !== 'undefined' ? process.env[name] : undefined;
  const fromMeta =
    typeof import.meta !== 'undefined'
      ? (import.meta.env as Record<string, string | undefined>)[name]
      : undefined;
  const value = fromProcess ?? fromMeta;
  return value && String(value).trim() !== '' ? String(value).trim() : undefined;
}

export const plannerEnv = {
  stripeSecretKey: () => read('STRIPE_SECRET_KEY'),
  stripeWebhookSecret: () => read('STRIPE_WEBHOOK_SECRET'),
  openaiApiKey: () => read('OPENAI_API_KEY'),
  openaiBaseUrl: () => read('OPENAI_BASE_URL'),
  plannerAiModel: () => read('PLANNER_AI_MODEL') || DEFAULT_PLANNER_MODEL,
  siteUrl: () =>
    read('SITE_URL') ||
    read('URL') ||
    read('DEPLOY_PRIME_URL') ||
    read('PUBLIC_SITE_URL') ||
    'http://localhost:4321',
};
