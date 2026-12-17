import type { APIRoute } from 'astro';
import {
  googleAuthorizeUrl,
  googleCallbackPath,
  googleOAuthConfigured,
} from '../../../../lib/auth/google.ts';
import { authEnv } from '../../../../lib/auth/env.ts';
import { json, safeNextPath } from '../../../../lib/auth/http.ts';
import { upsertGoogleUser } from '../../../../lib/auth/users.ts';
import { setSessionCookie } from '../../../../lib/auth/session.ts';

export const prerender = false;

export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const next = safeNextPath(url.searchParams.get('next'), '/cuenta/');

  if (!googleOAuthConfigured()) {
    // Preview / Deploy Preview: simulated Google login.
    const user = await upsertGoogleUser({
      email: 'preview.google@explora-bangkok.local',
      name: 'Viajero Google (preview)',
      googleSub: 'preview-google-sub',
      provider: 'preview-google',
    });
    setSessionCookie(cookies, user.id);
    return redirect(next);
  }

  const state = Buffer.from(
    JSON.stringify({ next, n: crypto.randomUUID() }),
  ).toString('base64url');
  cookies.set('eb_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
    secure: authEnv.isProductionHttps(),
  });

  const redirectUri = `${authEnv.siteUrl().replace(/\/$/, '')}${googleCallbackPath()}`;
  return redirect(googleAuthorizeUrl(state, redirectUri));
};

export const POST: APIRoute = async ({ request, cookies }) => {
  // JSON helper for SPA-style simulated Google in preview.
  let body: { next?: string } = {};
  try {
    body = await request.json();
  } catch {
    /* empty */
  }
  if (googleOAuthConfigured()) {
    return json({ error: 'Usa el flujo OAuth de Google.' }, 400);
  }
  const user = await upsertGoogleUser({
    email: 'preview.google@explora-bangkok.local',
    name: 'Viajero Google (preview)',
    googleSub: 'preview-google-sub',
    provider: 'preview-google',
  });
  setSessionCookie(cookies, user.id);
  return json({
    user,
    next: safeNextPath(body.next, '/cuenta/'),
    previewGoogle: true,
  });
};
