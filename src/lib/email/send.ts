import { authEnv } from '../auth/env.ts';
import { kvGetJson, kvListKeys, kvSetJson } from '../store/kv.ts';
import { STORE_EMAIL_PREVIEWS } from '../auth/types.ts';

export interface OutboundEmail {
  id: string;
  to: string;
  subject: string;
  html: string;
  kind: 'welcome' | 'password-reset' | 'guide-ready';
  createdAt: string;
  previewMode: boolean;
  meta?: Record<string, string>;
}

export async function sendTransactionalEmail(input: {
  to: string;
  subject: string;
  html: string;
  kind: OutboundEmail['kind'];
  meta?: Record<string, string>;
}): Promise<{ ok: true; email: OutboundEmail; previewMode: boolean } | { ok: false; error: string }> {
  const id = crypto.randomUUID();
  const previewMode = !authEnv.emailConfigured();
  const email: OutboundEmail = {
    id,
    to: input.to,
    subject: input.subject,
    html: input.html,
    kind: input.kind,
    createdAt: new Date().toISOString(),
    previewMode,
    meta: input.meta,
  };

  await kvSetJson(STORE_EMAIL_PREVIEWS, id, email);
  await kvSetJson(STORE_EMAIL_PREVIEWS, `to:${input.to.toLowerCase()}:${id}`, {
    emailId: id,
  });

  if (previewMode) {
    return { ok: true, email, previewMode: true };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authEnv.resendApiKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: authEnv.emailFrom(),
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error('[email/resend]', res.status, text);
      // Keep preview stored so Deploy Preview / debugging still works.
      return { ok: true, email: { ...email, previewMode: true }, previewMode: true };
    }
    return { ok: true, email, previewMode: false };
  } catch (err) {
    console.error('[email/resend]', err);
    return { ok: true, email: { ...email, previewMode: true }, previewMode: true };
  }
}

export async function getEmailPreview(id: string): Promise<OutboundEmail | null> {
  return kvGetJson<OutboundEmail>(STORE_EMAIL_PREVIEWS, id);
}

export async function listRecentEmailPreviews(limit = 20): Promise<OutboundEmail[]> {
  const keys = await kvListKeys(STORE_EMAIL_PREVIEWS);
  const ids = keys.filter((k) => !k.includes(':'));
  const emails: OutboundEmail[] = [];
  for (const id of ids.slice(-limit * 2)) {
    const e = await getEmailPreview(id);
    if (e) emails.push(e);
  }
  emails.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return emails.slice(0, limit);
}
