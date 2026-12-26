import type { APIContext } from 'astro';
import { getUserById, asPublicUser } from './users.ts';
import { readSessionUserId } from './session.ts';
import type { PublicUser, UserRecord } from './types.ts';

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

export async function requireUser(
  cookies: APIContext['cookies'],
): Promise<{ user: UserRecord; publicUser: PublicUser } | null> {
  const userId = readSessionUserId(cookies);
  if (!userId) return null;
  const user = await getUserById(userId);
  if (!user) return null;
  return { user, publicUser: asPublicUser(user) };
}

export function safeNextPath(next: string | null | undefined, fallback = '/cuenta/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return fallback;
  return next;
}
