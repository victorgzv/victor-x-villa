import type { APIRoute } from 'astro';
import { checkAbuseLimit, clientIp } from '../../../lib/auth/abuse.ts';
import { welcomeEmailHtml } from '../../../lib/email/templates.ts';
import { sendTransactionalEmail } from '../../../lib/email/send.ts';
import { json } from '../../../lib/auth/http.ts';
import { setSessionCookie } from '../../../lib/auth/session.ts';
import { createPasswordUser } from '../../../lib/auth/users.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  const abuse = await checkAbuseLimit({
    bucket: 'register',
    id: clientIp(request),
    limit: 10,
    windowMs: 60 * 60 * 1000,
    message: 'Demasiados registros desde esta red. Espera un rato e inténtalo de nuevo.',
  });
  if (!abuse.allowed) {
    return json({ error: abuse.message, code: 'RATE_LIMIT' }, 429);
  }

  let body: { email?: string; password?: string; name?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo no válido.' }, 400);
  }

  const result = await createPasswordUser({
    email: body.email || '',
    password: body.password || '',
    name: body.name || '',
  });
  if ('error' in result) return json({ error: result.error }, 400);

  setSessionCookie(cookies, result.user.id);

  const mail = welcomeEmailHtml(result.user.name);
  const sent = await sendTransactionalEmail({
    to: result.user.email,
    subject: mail.subject,
    html: mail.html,
    kind: 'welcome',
  });

  return json({
    user: result.user,
    emailPreviewId: sent.ok ? sent.email.id : null,
    emailPreviewMode: sent.ok ? sent.previewMode : true,
  });
};
