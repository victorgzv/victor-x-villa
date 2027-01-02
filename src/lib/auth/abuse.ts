/**
 * Lightweight IP/email abuse protection for auth + planner paid endpoints.
 * Uses Netlify Blobs when available, with in-memory fallback for local/tests.
 */
import { getStore } from '@netlify/blobs';

const memory = new Map<string, { count: number; resetAt: number }>();

function windowKey(bucket: string, id: string, windowMs: number): string {
  const slot = Math.floor(Date.now() / windowMs);
  return `${bucket}:${id}:${slot}`;
}

async function readCount(key: string): Promise<number> {
  try {
    const store = getStore({ name: 'planner-rate-limits', consistency: 'strong' });
    const value = await store.get(key, { type: 'json' });
    if (value && typeof value === 'object' && 'count' in value) {
      return Number((value as { count: number }).count) || 0;
    }
    return 0;
  } catch {
    const hit = memory.get(key);
    if (!hit) return 0;
    if (hit.resetAt < Date.now()) {
      memory.delete(key);
      return 0;
    }
    return hit.count;
  }
}

async function writeCount(key: string, count: number, ttlMs: number): Promise<void> {
  const resetAt = Date.now() + ttlMs;
  memory.set(key, { count, resetAt });
  try {
    const store = getStore({ name: 'planner-rate-limits', consistency: 'strong' });
    await store.setJSON(key, { count, resetAt, updatedAt: new Date().toISOString() });
  } catch {
    // Memory fallback already written.
  }
}

export async function checkAbuseLimit(opts: {
  bucket: string;
  id: string;
  limit: number;
  windowMs: number;
  message: string;
}): Promise<{ allowed: boolean; remaining: number; message?: string }> {
  const key = windowKey(opts.bucket, opts.id || 'unknown', opts.windowMs);
  const count = await readCount(key);
  if (count >= opts.limit) {
    return { allowed: false, remaining: 0, message: opts.message };
  }
  await writeCount(key, count + 1, opts.windowMs);
  return { allowed: true, remaining: Math.max(0, opts.limit - count - 1) };
}

export function clientIp(request: Request): string {
  const nf = request.headers.get('x-nf-client-connection-ip');
  if (nf) return nf.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}
