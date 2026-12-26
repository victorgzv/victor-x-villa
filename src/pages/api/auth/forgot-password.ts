import type { APIRoute } from 'astro';
import { checkAbuseLimit, clientIp } from '../../../lib/auth/abuse.ts';
import { authEnv } from '../../../lib/auth/env.ts';
import { json } from '../../../lib/auth/http.ts';
import { createResetToken } from '../../../lib/auth/tokens.ts';
import { getUserByEmail } from '../../../lib/auth/users.ts';
import { passwordResetEmailHtml, siteOrigin } from '../../../lib/email/templates.ts';
import { sendTransactionalEmail } from '../../../lib/email/send.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const abuse = await checkAbuseLimit({
    bucket: 'forgot',
    id: clientIp(request),
    limit: 8,
    windowMs: 60 * 60 * 1000,
    message: 'Demasiadas solicitudes de restablecimiento. Espera un rato e inténtalo de nuevo.',
  });
  if (!abuse.allowed) {
    return json({ error: abuse.message, code: 'RATE_LIMIT' }, 429);
  }

  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo no válido.' }, 400);
  }

  const email = (body.email || '').trim().toLowerCase();
  // Always return ok to avoid account enumeration.
  const generic = {
    ok: true,
    message:
      'Si existe una cuenta con ese email, te hemos enviado un enlace para restablecer la contraseña.',
  };

  const user = await getUserByEmail(email);
  if (!user) return json(generic);

  const token = await createResetToken(user.id, user.email);
  const resetUrl = `${siteOrigin()}/cuenta/restablecer/?token=${encodeURIComponent(token.token)}`;
  const mail = passwordResetEmailHtml(user.name, resetUrl);
  const sent = await sendTransactionalEmail({
    to: user.email,
    subject: mail.subject,
    html: mail.html,
    kind: 'password-reset',
    meta: { resetUrl },
  });

  return json({
    ...generic,
    emailPreviewId: sent.ok ? sent.email.id : null,
    emailPreviewMode: sent.ok ? sent.previewMode : !authEnv.emailConfigured(),
  });
};
