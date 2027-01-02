import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4322';
const OUT = '/opt/cursor/artifacts';
mkdirSync(OUT, { recursive: true });

async function dismiss(page) {
  await page.evaluate(() => {
    try {
      localStorage.setItem('explora-bangkok-cookie-consent', 'rejected');
    } catch {}
    document.querySelector('.cookie-banner')?.setAttribute('hidden', '');
  });
}

const browser = await chromium.launch({ headless: true });
const results = [];

for (const theme of ['light', 'dark']) {
  for (const vp of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1280, height: 800 },
  ]) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
    });
    await page.addInitScript((t) => {
      localStorage.setItem('explora-bangkok-theme', t);
    }, theme);

    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await dismiss(page);
    await page.reload({ waitUntil: 'networkidle' });
    await dismiss(page);
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);

    const home = await page.evaluate(() => ({
      overflow:
        document.documentElement.scrollHeight - document.documentElement.clientHeight,
      badge: document.querySelector('.home-landing__badge')?.textContent?.trim(),
      title: document.querySelector('.home-landing__soon-title')?.textContent?.trim(),
      hasCta: Boolean(document.querySelector('a[href="/planificador/"]')),
    }));
    results.push({ page: '/', theme, vp: vp.name, ...home });
    await page.screenshot({ path: `${OUT}/dual-home-${theme}-${vp.name}.png` });

    await page.goto(`${BASE}/planificador/`, { waitUntil: 'networkidle' });
    await dismiss(page);
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.waitForSelector('.pl-mode', { timeout: 15000 });
    await page.screenshot({ path: `${OUT}/dual-modes-${theme}-${vp.name}.png` });

    // Bangkok path (default)
    await page.getByRole('button', { name: '3 días' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'En pareja' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click(); // style already set
    await page.getByRole('button', { name: 'Sukhumvit / Asok / Thonglor' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'Templos y casco antiguo' }).click();
    await page.getByRole('button', { name: 'Street food y mercados nocturnos' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'Ver mi preview →' }).click();
    await page.waitForSelector('.pl-paywall', { timeout: 10000 });
    await page.waitForSelector('.pl-value', { timeout: 5000 });
    const bkkPreview = await page.evaluate(() => ({
      routeCards: document.querySelectorAll('.pl-route--rich .pl-route__stop').length,
      lockedDays: document.querySelectorAll('.pl-locked__item').length,
      valueBlock: Boolean(document.querySelector('.pl-value')),
      zonesVisible: document.querySelectorAll('.pl-zone').length > 0,
    }));
    results.push({ page: '/planificador/bkk-preview', theme, vp: vp.name, ...bkkPreview });
    await page.screenshot({ path: `${OUT}/dual-bkk-preview-${theme}-${vp.name}.png` });

    if (theme === 'light' && vp.name === 'mobile') {
      // Register via API so the session cookie is on the browser context
      const email = `verify_${Date.now()}@example.com`;
      const reg = await page.request.post(`${BASE}/api/auth/register`, {
        data: { name: 'Verify', email, password: 'testpass12' },
      });
      if (!reg.ok()) throw new Error(`register failed ${reg.status()}`);

      // Re-run Bangkok quiz quickly to paywall
      await page.goto(`${BASE}/planificador/`, { waitUntil: 'networkidle' });
      await dismiss(page);
      await page.waitForSelector('.pl-mode', { timeout: 15000 });
      const authed = await page.evaluate(async () => {
        const r = await fetch('/api/auth/me');
        const j = await r.json();
        return Boolean(j.user);
      });
      results.push({ page: '/auth-check', authed });
      if (!authed) throw new Error('session cookie missing after register');

      await page.getByRole('button', { name: '3 días' }).click();
      await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'En pareja' }).click();
      await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'Sukhumvit / Asok / Thonglor' }).click();
      await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'Templos y casco antiguo' }).click();
      await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'Ver mi preview →' }).click();
      await page.waitForSelector('.pl-paywall', { timeout: 10000 });

      await page.getByRole('button', { name: /Modo vista previa/ }).click();
      await page.waitForURL(/\/(cuenta\/emails|guia\/)/, { timeout: 45000 });
      const afterUnlock = page.url();
      results.push({ page: '/unlock-redirect', url: afterUnlock });
      await page.screenshot({ path: `${OUT}/dual-unlocked-mobile-light.png` });

      if (afterUnlock.includes('/cuenta/emails')) {
        await page.getByRole('link', { name: /Abrir enlace mágico/ }).click();
        await page.waitForURL(/\/guia\//, { timeout: 20000 });
      }
      await page.waitForSelector('.gd-app', { timeout: 20000 });
      await page.waitForSelector('.gd-map', { timeout: 15000 });
      const guide = await page.evaluate(() => ({
        map: Boolean(document.querySelector('.gd-map')),
        phones: Boolean(document.querySelector('.gd-phones')),
        advisory: Boolean(document.querySelector('#asesoria')),
        affiliates: document.querySelectorAll('.gd-aff li').length,
      }));
      results.push({ page: '/guia', ...guide });
      await page.screenshot({ path: `${OUT}/guide-mobile-light.png` });

      // Thailand preview (no unlock) from planner
      await page.goto(`${BASE}/planificador/`, { waitUntil: 'networkidle' });
      await dismiss(page);
      await page.getByRole('tab', { name: /Ruta por Tailandia/ }).click();
      await page.getByRole('button', { name: '8–10 días' }).click();
      for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'Bangkok a fondo' }).click();
      await page.getByRole('button', { name: 'Playas e islas' }).click();
      await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'Siguiente →' }).click();
      await page.getByRole('button', { name: 'Ver mi preview →' }).click();
      await page.waitForSelector('.pl-route-board__strip', { timeout: 10000 });
      const th = await page.evaluate(() => ({
        strip: document.querySelector('.pl-route-board__strip')?.textContent || '',
        hasVuelta: (document.querySelector('.pl-route-board__strip')?.textContent || '').includes('vuelta'),
      }));
      results.push({ page: '/planificador/th-preview', ...th });
      await page.screenshot({ path: `${OUT}/dual-th-preview-mobile-light.png` });
    }

    await page.close();
  }
}

await browser.close();
const homeMobile = results.find((r) => r.page === '/' && r.vp === 'mobile' && r.theme === 'light');
const fail = [];
if ((homeMobile?.overflow ?? 99) > 2) fail.push(`home scrolls ${homeMobile.overflow}`);
if (!String(homeMobile?.title || '').includes('Bangkok')) fail.push('home title missing Bangkok');
console.log(JSON.stringify({ results, fail }, null, 2));
if (fail.length) process.exit(1);
console.log('OK');
