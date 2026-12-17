import type { APIRoute } from 'astro';
import { json } from '../../../lib/auth/http.ts';
import { getEmailPreview, listRecentEmailPreviews } from '../../../lib/email/send.ts';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const id = url.searchParams.get('id');
  if (id) {
    const email = await getEmailPreview(id);
    if (!email) return json({ error: 'Email no encontrado.' }, 404);
    return json({ email });
  }
  const emails = await listRecentEmailPreviews(30);
  return json({ emails, previewOnly: true });
};
