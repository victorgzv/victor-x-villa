import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4322';
const OUT = '/opt/cursor/artifacts';
mkdirSync(OUT, { recursive: true });

async function dismissChrome(page) {
  await page.evaluate(() => {
    try {
      localStorage.setItem('explora-bangkok-cookie-consent', 'rejected');
    } catch {}
    document.querySelector('.cookie-banner')?.setAttribute('hidden', '');
  });
}

async function shot(page, name) {
  await page.screenshot({
    path: `${OUT}/${name}.png`,
    fullPage: false,
  });
}

async function measureHome(page) {
  return page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    clientHeight: document.documentElement.clientHeight,
    overflow: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    hasPlannerCta: Boolean(document.querySelector('a[href="/planificador/"]')),
    badge: document.querySelector('.home-landing__badge')?.textContent?.trim() || null,
    navHasPlanner: [...document.querySelectorAll('.nav-link')].some((a) =>
      a.textContent?.includes('Planificador'),
    ),
  }));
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
    await dismissChrome(page);
    await page.reload({ waitUntil: 'networkidle' });
    await dismissChrome(page);
    await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
    }, theme);

    const home = await measureHome(page);
    results.push({ page: '/', theme, vp: vp.name, ...home });
    await shot(page, `planner-home-${theme}-${vp.name}`);

    // Planner page
    await page.goto(`${BASE}/planificador/`, { waitUntil: 'networkidle' });
    await dismissChrome(page);
    await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
    }, theme);
    await page.waitForSelector('.pl-app', { timeout: 15000 });
    await shot(page, `planner-quiz-${theme}-${vp.name}`);

    // Fast-forward questionnaire to preview
    await page.getByRole('button', { name: '8–10 días' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'En pareja' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'Equilibrado' }).first().click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'Bangkok a fondo' }).click();
    await page.getByRole('button', { name: 'Playas e islas' }).click();
    await page.getByRole('button', { name: 'Siguiente →' }).click();
    await page.getByRole('button', { name: 'Ver mi preview →' }).click();
    await page.waitForSelector('.pl-paywall', { timeout: 10000 });
    await shot(page, `planner-preview-${theme}-${vp.name}`);

    if (theme === 'light' && vp.name === 'mobile') {
      const previewBtn = page.getByRole('button', {
        name: /Modo vista previa/,
      });
      await previewBtn.click();
      await page.waitForSelector('.pl-itin', { timeout: 30000 });
      await shot(page, `planner-unlocked-mobile-light`);
      const days = await page.locator('.pl-tab').count();
      const affiliates = await page.locator('.pl-affiliates li').count();
      results.push({
        page: '/planificador/unlocked',
        theme,
        vp: vp.name,
        days,
        affiliates,
        hasPrint: await page.getByRole('button', { name: /Imprimir/ }).isVisible(),
      });
    }

    await page.close();
  }
}

await browser.close();

const homeMobile = results.find((r) => r.page === '/' && r.vp === 'mobile' && r.theme === 'light');
const homeDesktop = results.find((r) => r.page === '/' && r.vp === 'desktop' && r.theme === 'light');
const fail = [];
if (!homeMobile?.hasPlannerCta) fail.push('missing planner CTA on home');
if (!homeMobile?.navHasPlanner) fail.push('missing nav link');
if ((homeMobile?.overflow ?? 99) > 2) fail.push(`mobile home scrolls by ${homeMobile.overflow}`);
if ((homeDesktop?.overflow ?? 99) > 2) fail.push(`desktop home scrolls by ${homeDesktop.overflow}`);

console.log(JSON.stringify({ results, fail }, null, 2));
if (fail.length) process.exit(1);
console.log('OK');
