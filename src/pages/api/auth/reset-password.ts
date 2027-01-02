import type { APIRoute } from 'astro';
import { json } from '../../../lib/auth/http.ts';
import { setSessionCookie } from '../../../lib/auth/session.ts';
import { consumeResetToken } from '../../../lib/auth/tokens.ts';
import { asPublicUser, getUserById, updatePassword } from '../../../lib/auth/users.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  let body: { token?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo no válido.' }, 400);
  }

  const password = body.password || '';
  if (password.length < 8) {
    return json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, 400);
  }

  const consumed = await consumeResetToken(body.token || '');
  if (!consumed.ok) {
    const msg =
      consumed.reason === 'expired'
        ? 'El enlace de restablecimiento ha caducado. Solicita uno nuevo.'
        : consumed.reason === 'used'
          ? 'Este enlace ya se usó. Solicita uno nuevo.'
          : 'Enlace no válido.';
    return json({ error: msg, code: consumed.reason }, 400);
  }

  const ok = await updatePassword(consumed.record.userId, password);
  if (!ok) return json({ error: 'No se pudo actualizar la contraseña.' }, 500);

  setSessionCookie(cookies, consumed.record.userId);
  const user = await getUserById(consumed.record.userId);
  return json({ user: user ? asPublicUser(user) : null });
};
