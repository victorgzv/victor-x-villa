import { createHmac, timingSafeEqual } from 'node:crypto';
import type { APIContext } from 'astro';
import { SESSION_COOKIE, SESSION_TTL_MS } from './types.ts';
import { authEnv } from './env.ts';

export interface SessionPayload {
  userId: string;
  exp: number;
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function secretOrDev(): string {
  return authEnv.sessionSecret() || 'dev-session-secret-not-for-production';
}

export function encodeSession(userId: string, ttlMs = SESSION_TTL_MS): string {
  const exp = Date.now() + ttlMs;
  const body = `${userId}.${exp}`;
  const sig = sign(body, secretOrDev());
  return `${body}.${sig}`;
}

export function decodeSession(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, expRaw, sig] = parts;
  if (!userId || !expRaw || !sig) return null;
  const body = `${userId}.${expRaw}`;
  const expected = sign(body, secretOrDev());
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;
  return { userId, exp };
}

export function sessionCookieOptions(maxAgeSec = Math.floor(SESSION_TTL_MS / 1000)) {
  return {
    httpOnly: true,
    secure: authEnv.isProductionHttps(),
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSec,
  };
}

export function setSessionCookie(cookies: APIContext['cookies'], userId: string): void {
  cookies.set(SESSION_COOKIE, encodeSession(userId), sessionCookieOptions());
}

export function clearSessionCookie(cookies: APIContext['cookies']): void {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

export function readSessionUserId(cookies: APIContext['cookies']): string | null {
  const raw = cookies.get(SESSION_COOKIE)?.value;
  const payload = decodeSession(raw);
  return payload?.userId ?? null;
}
