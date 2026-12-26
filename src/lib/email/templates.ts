import { authEnv } from '../auth/env.ts';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width"/><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f4f6f8;font-family:Georgia,'Times New Roman',serif;color:#1a1f2e;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f6f8;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border:1px solid #e2e6ee;border-radius:12px;overflow:hidden;">
        <tr><td style="background:#2457D6;color:#fff;padding:20px 28px;font-family:system-ui,sans-serif;font-size:14px;letter-spacing:0.04em;text-transform:uppercase;">Explora Bangkok</td></tr>
        <tr><td style="padding:28px;">
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;">${escapeHtml(title)}</h1>
          ${body}
          <p style="margin:28px 0 0;font-size:13px;color:#667085;font-family:system-ui,sans-serif;">Explora Bangkok · Instagram @explorabangkok</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export function welcomeEmailHtml(name: string): { subject: string; html: string } {
  const subject = 'Bienvenido a Explora Bangkok';
  const html = layout(
    `Hola ${name || 'viajero'}`,
    `<p style="font-size:16px;line-height:1.6;">Tu cuenta ya está lista. Desde <strong>Mi cuenta</strong> podrás abrir todas tus guías compradas cuando quieras.</p>
     <p style="font-size:16px;line-height:1.6;">Cuando generes un itinerario, te enviaremos un enlace único a tu guía interactiva.</p>`,
  );
  return { subject, html };
}

export function passwordResetEmailHtml(
  name: string,
  resetUrl: string,
): { subject: string; html: string } {
  const subject = 'Restablecer tu contraseña — Explora Bangkok';
  const html = layout(
    'Restablece tu contraseña',
    `<p style="font-size:16px;line-height:1.6;">Hola ${escapeHtml(name || '')}, hemos recibido una solicitud para cambiar tu contraseña.</p>
     <p style="margin:24px 0;"><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#2457D6;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-family:system-ui,sans-serif;font-size:15px;">Elegir nueva contraseña</a></p>
     <p style="font-size:14px;line-height:1.5;color:#667085;font-family:system-ui,sans-serif;">Este enlace caduca en 1 hora. Si no pediste el cambio, ignora este email.</p>
     <p style="font-size:13px;word-break:break-all;font-family:system-ui,sans-serif;"><a href="${escapeHtml(resetUrl)}">${escapeHtml(resetUrl)}</a></p>`,
  );
  return { subject, html };
}

export function guideReadyEmailHtml(input: {
  name: string;
  guideTitle: string;
  magicUrl: string;
}): { subject: string; html: string } {
  const subject = `Tu guía está lista: ${input.guideTitle}`;
  const html = layout(
    'Tu guía interactiva está lista',
    `<p style="font-size:16px;line-height:1.6;">Hola ${escapeHtml(input.name || '')}, ya puedes abrir <strong>${escapeHtml(input.guideTitle)}</strong>.</p>
     <p style="font-size:16px;line-height:1.6;">Este enlace es <strong>de un solo uso</strong> y caduca en 24 horas. Al abrirlo, iniciamos tu sesión de forma segura.</p>
     <p style="margin:24px 0;"><a href="${escapeHtml(input.magicUrl)}" style="display:inline-block;background:#2457D6;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-family:system-ui,sans-serif;font-size:15px;">Abrir mi guía →</a></p>
     <p style="font-size:13px;word-break:break-all;font-family:system-ui,sans-serif;"><a href="${escapeHtml(input.magicUrl)}">${escapeHtml(input.magicUrl)}</a></p>
     <p style="font-size:14px;line-height:1.5;color:#667085;font-family:system-ui,sans-serif;">Si el enlace ya se usó o caducó, entra en tu cuenta con el mismo email/Google y abre la guía desde «Mis guías».</p>`,
  );
  return { subject, html };
}

export function siteOrigin(): string {
  return authEnv.siteUrl().replace(/\/$/, '');
}
