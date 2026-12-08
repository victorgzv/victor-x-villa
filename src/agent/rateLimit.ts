import { getStore } from '@netlify/blobs';
import { agentEnv } from './env.ts';

export type RateLimitReason = 'session' | 'ip' | null;

export interface RateLimitResult {
  allowed: boolean;
  reason: RateLimitReason;
  sessionRemaining: number;
  ipRemaining: number;
  message?: string;
}

const memoryStore = new Map<string, { count: number; day?: string }>();

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function sessionMessage(): string {
  return `Has llegado al límite de mensajes de esta conversación (${agentEnv.maxMessagesPerSession()}). Empieza una conversación nueva o vuelve más tarde.`;
}

function ipMessage(): string {
  return `Has llegado al límite diario de mensajes desde tu red (${agentEnv.maxMessagesPerIpPerDay()}). Vuelve mañana.`;
}

async function readCount(key: string): Promise<number> {
  try {
    const store = getStore({ name: 'chat-rate-limits', consistency: 'strong' });
    const value = await store.get(key, { type: 'json' });
    if (value && typeof value === 'object' && 'count' in value) {
      return Number((value as { count: number }).count) || 0;
    }
    return 0;
  } catch {
    return memoryStore.get(key)?.count ?? 0;
  }
}

async function writeCount(key: string, count: number, day?: string): Promise<void> {
  const payload = { count, day: day ?? null, updatedAt: new Date().toISOString() };
  memoryStore.set(key, { count, day });
  try {
    const store = getStore({ name: 'chat-rate-limits', consistency: 'strong' });
    await store.setJSON(key, payload);
  } catch {
    // Local/dev without Blobs: memory fallback already updated.
  }
}

/**
 * Enforce per-session and per-IP daily caps before calling the model.
 * Counts user messages that will be sent (typically +1).
 */
export async function checkAndIncrementRateLimit(opts: {
  sessionId: string;
  ip: string;
  incrementBy?: number;
}): Promise<RateLimitResult> {
  const incrementBy = opts.incrementBy ?? 1;
  const maxSession = agentEnv.maxMessagesPerSession();
  const maxIp = agentEnv.maxMessagesPerIpPerDay();
  const day = utcDay();

  const sessionKey = `session:${opts.sessionId}`;
  const ipKey = `ip:${opts.ip}:${day}`;

  const [sessionCount, ipCount] = await Promise.all([
    readCount(sessionKey),
    readCount(ipKey),
  ]);

  if (sessionCount + incrementBy > maxSession) {
    return {
      allowed: false,
      reason: 'session',
      sessionRemaining: Math.max(0, maxSession - sessionCount),
      ipRemaining: Math.max(0, maxIp - ipCount),
      message: sessionMessage(),
    };
  }

  if (ipCount + incrementBy > maxIp) {
    return {
      allowed: false,
      reason: 'ip',
      sessionRemaining: Math.max(0, maxSession - sessionCount),
      ipRemaining: Math.max(0, maxIp - ipCount),
      message: ipMessage(),
    };
  }

  const nextSession = sessionCount + incrementBy;
  const nextIp = ipCount + incrementBy;
  await Promise.all([
    writeCount(sessionKey, nextSession),
    writeCount(ipKey, nextIp, day),
  ]);

  return {
    allowed: true,
    reason: null,
    sessionRemaining: Math.max(0, maxSession - nextSession),
    ipRemaining: Math.max(0, maxIp - nextIp),
  };
}

export function clientIpFromRequest(request: Request): string {
  const nf = request.headers.get('x-nf-client-connection-ip');
  if (nf) return nf.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}
