import { authEnv } from './env.ts';

const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO = 'https://openidconnect.googleapis.com/v1/userinfo';

export function googleOAuthConfigured(): boolean {
  return authEnv.googleConfigured();
}

export function googleAuthorizeUrl(state: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: authEnv.googleClientId()!,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    include_granted_scopes: 'true',
    state,
    prompt: 'select_account',
  });
  return `${GOOGLE_AUTH}?${params.toString()}`;
}

export async function exchangeGoogleCode(
  code: string,
  redirectUri: string,
): Promise<{
  email: string;
  name: string;
  sub: string;
} | null> {
  const body = new URLSearchParams({
    code,
    client_id: authEnv.googleClientId()!,
    client_secret: authEnv.googleClientSecret()!,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });
  const tokenRes = await fetch(GOOGLE_TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!tokenRes.ok) {
    console.error('[google/token]', await tokenRes.text());
    return null;
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) return null;

  const infoRes = await fetch(GOOGLE_USERINFO, {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!infoRes.ok) {
    console.error('[google/userinfo]', await infoRes.text());
    return null;
  }
  const info = (await infoRes.json()) as {
    email?: string;
    name?: string;
    sub?: string;
  };
  if (!info.email || !info.sub) return null;
  return {
    email: info.email,
    name: info.name || info.email.split('@')[0] || 'Viajero',
    sub: info.sub,
  };
}

export function googleCallbackPath(): string {
  return '/api/auth/google/callback';
}
