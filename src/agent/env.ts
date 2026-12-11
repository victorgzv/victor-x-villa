/** Server-only env helpers. Never expose secrets with a PUBLIC_ prefix. */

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

function readBool(name: string, fallback = false): boolean {
  const raw = read(name);
  if (raw === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw.toLowerCase());
}

function readInt(name: string, fallback: number): number {
  const raw = read(name);
  if (raw === undefined) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const agentEnv = {
  openaiApiKey: () => read('OPENAI_API_KEY'),
  openaiBaseUrl: () => read('OPENAI_BASE_URL'),
  toolsEnabled: () => readBool('TOOLS_ENABLED', false),
  ragEnabled: () => readBool('RAG_ENABLED', false),
  supabaseUrl: () => read('SUPABASE_URL'),
  supabaseServiceKey: () => read('SUPABASE_SERVICE_KEY'),
  maxMessagesPerSession: () => readInt('MAX_MESSAGES_PER_SESSION', 20),
  maxMessagesPerIpPerDay: () => readInt('MAX_MESSAGES_PER_IP_PER_DAY', 30),
  maxOutputTokens: () => readInt('MAX_OUTPUT_TOKENS', 800),
};
