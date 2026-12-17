import type { APIRoute } from 'astro';
import { json } from '../../../lib/auth/http.ts';
import { clearSessionCookie } from '../../../lib/auth/session.ts';

export const prerender = false;

export const POST: APIRoute = async ({ cookies }) => {
  clearSessionCookie(cookies);
  return json({ ok: true });
};
