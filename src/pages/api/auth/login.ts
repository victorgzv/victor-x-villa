import type { APIRoute } from 'astro';
import { checkAbuseLimit, clientIp } from '../../../lib/auth/abuse.ts';
import { json } from '../../../lib/auth/http.ts';
import { setSessionCookie } from '../../../lib/auth/session.ts';
import { authenticatePassword } from '../../../lib/auth/users.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  const abuse = await checkAbuseLimit({
    bucket: 'login',
    id: clientIp(request),
    limit: 30,
    windowMs: 15 * 60 * 1000,
    message: 'Demasiados intentos de acceso. Espera unos minutos e inténtalo de nuevo.',
  });
  if (!abuse.allowed) {
    return json({ error: abuse.message, code: 'RATE_LIMIT' }, 429);
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo no válido.' }, 400);
  }

  const result = await authenticatePassword(body.email || '', body.password || '');
  if ('error' in result) return json({ error: result.error }, 401);

  setSessionCookie(cookies, result.user.id);
  return json({ user: result.user });
};
