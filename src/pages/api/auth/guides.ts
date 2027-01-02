import type { APIRoute } from 'astro';
import { listGuidesForUser } from '../../../lib/auth/guides.ts';
import { json, requireUser } from '../../../lib/auth/http.ts';

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  const session = await requireUser(cookies);
  if (!session) return json({ error: 'Debes iniciar sesión.', code: 'AUTH' }, 401);

  const guides = await listGuidesForUser(session.user.id);
  return json({
    guides: guides.map((g) => ({
      id: g.id,
      title: g.title,
      mode: g.mode,
      previewMode: g.previewMode,
      createdAt: g.createdAt,
      days: (g.itinerary as { days?: unknown[] })?.days?.length ?? 0,
    })),
  });
};
