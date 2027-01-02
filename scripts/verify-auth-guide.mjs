/**
 * Headless API verification: register → preview unlock → magic link → burn → reuse denied.
 * Expects `astro dev` (or Netlify Dev) at BASE_URL.
 */
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4322').replace(/\/$/, '');

function cookieJar() {
  const jar = new Map();
  return {
    store(res) {
      const raw = res.headers.getSetCookie?.() || [];
      for (const line of raw) {
        const [pair] = line.split(';');
        const i = pair.indexOf('=');
        if (i > 0) jar.set(pair.slice(0, i), pair.slice(i + 1));
      }
      // Fallback for older undici
      const single = res.headers.get('set-cookie');
      if (single && raw.length === 0) {
        const [pair] = single.split(';');
        const i = pair.indexOf('=');
        if (i > 0) jar.set(pair.slice(0, i), pair.slice(i + 1));
      }
    },
    header() {
      return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
    },
    clear() {
      jar.clear();
    },
  };
}

async function req(path, { method = 'GET', body, jar, redirect = 'manual' } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    redirect,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(jar?.header() ? { Cookie: jar.header() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  jar?.store(res);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* html */
  }
  return { res, json, text };
}

const results = [];
const jar = cookieJar();
const email = `test_${Date.now()}@example.com`;
const password = 'testpass12';

{
  const { res, json } = await req('/api/auth/register', {
    method: 'POST',
    jar,
    body: { email, password, name: 'Tester' },
  });
  results.push({
    step: 'register',
    ok: res.status === 200 && json?.user?.email === email,
    status: res.status,
  });
}

{
  const { res, json } = await req('/api/planner/status', { jar });
  results.push({
    step: 'status-auth',
    ok: res.ok && json?.authenticated === true,
    status: res.status,
  });
}

let magicUrl = null;
let guideId = null;
{
  const answers = {
    mode: 'bangkok',
    duration: '3',
    month: 'Marzo',
    companion: 'pareja',
    budget: 'equilibrado',
    pace: 'equilibrado',
    stayArea: 'sukhumvit',
    returnFrom: 'bangkok',
    returnCity: '',
    interests: ['templos', 'street-food'],
    note: 'verify',
  };
  const { res, json } = await req('/api/planner/unlock', {
    method: 'POST',
    jar,
    body: {
      preview: true,
      sessionId: `preview_${crypto.randomUUID()}`,
      answers,
    },
  });
  magicUrl = json?.magicUrl || null;
  guideId = json?.guideId || null;
  results.push({
    step: 'unlock-preview',
    ok: res.ok && Boolean(magicUrl) && Boolean(guideId) && Boolean(json?.emailPreviewId),
    status: res.status,
    guideId,
  });
}

function toPath(absoluteOrPath) {
  try {
    const u = new URL(absoluteOrPath, BASE);
    return `${u.pathname}${u.search}`;
  } catch {
    return absoluteOrPath.replace(/^https?:\/\/[^/]+/, '') || '/';
  }
}

{
  const path = toPath(magicUrl);
  jar.clear(); // simulate opening email link without prior session
  const { res } = await req(path, { jar, redirect: 'manual' });
  const loc = res.headers.get('location') || '';
  results.push({
    step: 'magic-consume',
    ok: (res.status === 302 || res.status === 303 || res.status === 307) && loc.includes(`/guia/${guideId}`),
    status: res.status,
    location: loc,
  });
  // Follow redirect with cookie
  if (loc) {
    const follow = await req(toPath(loc), {
      jar,
      redirect: 'manual',
    });
    results.push({
      step: 'guide-after-magic',
      ok: follow.res.status === 200 && follow.text.includes('gd-app'),
      status: follow.res.status,
    });
  }
}

{
  jar.clear();
  const path = toPath(magicUrl);
  const { res } = await req(path, { jar, redirect: 'manual' });
  const loc = res.headers.get('location') || '';
  results.push({
    step: 'magic-reuse-denied',
    ok:
      (res.status === 302 || res.status === 303 || res.status === 307) &&
      loc.includes('/cuenta/entrar') &&
      (loc.includes('msg=used') || loc.includes('msg=invalid')),
    status: res.status,
    location: loc,
  });
}

{
  // Owner session can open guide without token
  const loginJar = cookieJar();
  await req('/api/auth/login', {
    method: 'POST',
    jar: loginJar,
    body: { email, password },
  });
  const { res, text } = await req(`/guia/${guideId}/`, { jar: loginJar });
  results.push({
    step: 'owner-direct',
    ok: res.status === 200 && text.includes('Mapa interactivo'),
    status: res.status,
  });
}

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({ base: BASE, results, failed: failed.length }, null, 2));
if (failed.length) process.exit(1);
