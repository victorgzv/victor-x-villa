import type { APIRoute } from 'astro';
import { authEnv } from '../../../../lib/auth/env.ts';
import {
  exchangeGoogleCode,
  googleCallbackPath,
  googleOAuthConfigured,
} from '../../../../lib/auth/google.ts';
import { safeNextPath } from '../../../../lib/auth/http.ts';
import { setSessionCookie } from '../../../../lib/auth/session.ts';
import { upsertGoogleUser } from '../../../../lib/auth/users.ts';

export const prerender = false;

export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  if (!googleOAuthConfigured()) {
    return redirect('/cuenta/entrar/?error=google_not_configured');
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const stored = cookies.get('eb_oauth_state')?.value;
  cookies.delete('eb_oauth_state', { path: '/' });

  if (!code || !state || !stored || state !== stored) {
    return redirect('/cuenta/entrar/?error=google_state');
  }

  let next = '/cuenta/';
  try {
    const parsed = JSON.parse(Buffer.from(state, 'base64url').toString('utf8')) as {
      next?: string;
    };
    next = safeNextPath(parsed.next, '/cuenta/');
  } catch {
    /* keep default */
  }

  const redirectUri = `${authEnv.siteUrl().replace(/\/$/, '')}${googleCallbackPath()}`;
  const profile = await exchangeGoogleCode(code, redirectUri);
  if (!profile) {
    return redirect('/cuenta/entrar/?error=google_exchange');
  }

  const user = await upsertGoogleUser({
    email: profile.email,
    name: profile.name,
    googleSub: profile.sub,
    provider: 'google',
  });
  setSessionCookie(cookies, user.id);
  return redirect(next);
};
