/**
 * Dark-mode contrast smoke checks for Explora Bangkok.
 * Captures screenshots and asserts text/link colors are not dark-on-dark.
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4321';
const OUT = '/opt/cursor/artifacts';
mkdirSync(OUT, { recursive: true });

function rgbOf(color) {
  const m = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relativeLuminance([r, g, b]) {
  const lin = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(fg, bg) {
  const L1 = relativeLuminance(fg);
  const L2 = relativeLuminance(bg);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

function isLightRgb(rgb) {
  if (!rgb) return false;
  return relativeLuminance(rgb) > 0.35;
}

async function dismissChrome(page) {
  await page.evaluate(() => {
    try {
      localStorage.setItem('explora-bangkok-cookie-consent', 'rejected');
    } catch {}
    document.querySelector('.cookie-banner')?.setAttribute('hidden', '');
  });
}

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.setAttribute('data-theme', t);
    try {
      localStorage.setItem('explora-bangkok-theme', t);
    } catch {}
  }, theme);
}

async function measureColors(page, selectors) {
  return page.evaluate((sels) => {
    const out = {};
    for (const [key, sel] of Object.entries(sels)) {
      const el = document.querySelector(sel);
      if (!el) {
        out[key] = null;
        continue;
      }
      const cs = getComputedStyle(el);
      const parent = el.closest('.card, .toc-sticky, .toc-mobile, .guias-search-panel, body') || el.parentElement;
      const bgCs = getComputedStyle(parent || document.body);
      out[key] = {
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        surface: bgCs.backgroundColor,
        text: (el.textContent || '').trim().slice(0, 80),
      };
    }
    return out;
  }, selectors);
}

function assertReadable(label, sample, minRatio = 4.5) {
  if (!sample) {
    console.log(`SKIP ${label}: element not found`);
    return true;
  }
  const fg = rgbOf(sample.color);
  const bg = rgbOf(sample.surface) || rgbOf(sample.backgroundColor);
  if (!fg || !bg) {
    console.log(`SKIP ${label}: could not parse colors (${sample.color} / ${sample.surface})`);
    return true;
  }
  // If surface is transparent, fall back to page bg approximation
  const ratio = contrastRatio(fg, bg);
  const ok = ratio >= minRatio && isLightRgb(fg);
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${label}: fg=${sample.color} on ${sample.surface} ratio=${ratio.toFixed(2)}`,
  );
  return ok;
}

function assertNotDarkBlue(label, sample) {
  if (!sample) {
    console.log(`SKIP ${label}: element not found`);
    return true;
  }
  const fg = rgbOf(sample.color);
  if (!fg) return true;
  // Brand fill #2457D6 ≈ (36, 87, 214) — too dark for dark surfaces as text
  const looksLikeBrandFill = fg[0] < 60 && fg[1] < 120 && fg[2] > 180;
  const ok = !looksLikeBrandFill && isLightRgb(fg);
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${label}: text should be light blue/ink, got ${sample.color}`,
  );
  return ok;
}

const failures = [];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// --- /guias/ search results dark mode ---
await page.goto(`${BASE}/guias/`, { waitUntil: 'networkidle', timeout: 60000 });
await dismissChrome(page);
await setTheme(page, 'dark');
await page.reload({ waitUntil: 'networkidle' });
await dismissChrome(page);
await setTheme(page, 'dark');

const searchInput = page.locator('.guias-search-input');
await searchInput.fill('bangkok');
await page.waitForTimeout(600);

await page.screenshot({
  path: `${OUT}/dark-guias-search-after.png`,
  fullPage: false,
});

const searchSamples = await measureColors(page, {
  title: 'a.guias-search-card h3',
  excerpt: 'a.guias-search-card .guias-search-excerpt',
  cat: 'a.guias-search-card .guias-search-cat',
  mark: 'a.guias-search-card mark',
});

if (!assertReadable('search card title', searchSamples.title, 4.5)) failures.push('search title');
if (!assertReadable('search card excerpt', searchSamples.excerpt, 4.5)) failures.push('search excerpt');
if (!assertNotDarkBlue('search card category', searchSamples.cat)) failures.push('search cat');

// Hover a search card title
const firstCard = page.locator('a.guias-search-card').first();
if ((await firstCard.count()) > 0) {
  await firstCard.hover();
  await page.waitForTimeout(200);
  const hoverTitle = await measureColors(page, { h3: 'a.guias-search-card:hover h3' });
  if (!assertNotDarkBlue('search card title hover', hoverTitle.h3)) failures.push('search hover');
}

// --- Guide page TOC hover ---
await page.goto(`${BASE}/guias/tailandia/`, { waitUntil: 'networkidle', timeout: 60000 });
await dismissChrome(page);
await setTheme(page, 'dark');

// Pick first guide link from pais page
const guideHref = await page.locator('#guides-grid a.guide-card, a.guide-card').first().getAttribute('href');
if (!guideHref) {
  console.log('FAIL could not find a guide link');
  failures.push('no guide');
} else {
  await page.goto(`${BASE}${guideHref}`, { waitUntil: 'networkidle', timeout: 60000 });
  await dismissChrome(page);
  await setTheme(page, 'dark');

  // Prefer desktop sidebar TOC (mobile TOC is display:none at ≥1024px)
  const tocLink = page.locator('.toc-sidebar .toc-nav a').first();
  if ((await tocLink.count()) === 0) {
    console.log('FAIL no desktop TOC links found');
    failures.push('no toc');
  } else {
    await tocLink.scrollIntoViewIfNeeded();
    await tocLink.hover();
    await page.waitForTimeout(250);

    await page.screenshot({
      path: `${OUT}/dark-guide-toc-hover-after.png`,
      fullPage: false,
    });

    const hovered = await tocLink.evaluate((el) => ({
      color: getComputedStyle(el).color,
      text: (el.textContent || '').trim().slice(0, 60),
    }));
    const sample = {
      color: hovered.color,
      surface: 'rgb(54, 59, 68)',
      backgroundColor: 'rgb(54, 59, 68)',
    };
    if (!assertNotDarkBlue('TOC hover text', sample)) failures.push('toc hover');
    console.log(`TOC hover color: ${hovered.color} (${hovered.text || ''})`);
  }

  // Category eyebrow
  const cat = await measureColors(page, { cat: '.guide-header .caps' });
  if (!assertNotDarkBlue('guide category eyebrow', cat.cat)) failures.push('guide cat');

  // Breadcrumb hover
  const crumb = page.locator('.breadcrumb-link').first();
  await crumb.hover();
  const crumbColor = await crumb.evaluate((el) => getComputedStyle(el).color);
  if (!assertNotDarkBlue('breadcrumb hover', { color: crumbColor, surface: 'rgb(43, 47, 54)' })) {
    failures.push('breadcrumb');
  }
}

// --- Light mode sanity: search titles still dark ---
await page.goto(`${BASE}/guias/`, { waitUntil: 'networkidle', timeout: 60000 });
await dismissChrome(page);
await setTheme(page, 'light');
await page.reload({ waitUntil: 'networkidle' });
await dismissChrome(page);
await setTheme(page, 'light');
await searchInput.fill('bangkok');
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/light-guias-search-sanity.png`, fullPage: false });

const lightSamples = await measureColors(page, {
  title: 'a.guias-search-card h3',
  excerpt: 'a.guias-search-card .guias-search-excerpt',
});
const lightTitle = rgbOf(lightSamples.title?.color);
const lightOk = lightTitle && relativeLuminance(lightTitle) < 0.25;
console.log(
  `${lightOk ? 'PASS' : 'FAIL'} light mode search title stays dark (${lightSamples.title?.color})`,
);
if (!lightOk) failures.push('light regression');

// Theme token check
const tokens = await page.evaluate(() => {
  document.documentElement.setAttribute('data-theme', 'dark');
  const dark = {
    blueInk: getComputedStyle(document.documentElement).getPropertyValue('--blue-ink').trim(),
    ink: getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(),
    muted: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim(),
  };
  document.documentElement.setAttribute('data-theme', 'light');
  const light = {
    blueInk: getComputedStyle(document.documentElement).getPropertyValue('--blue-ink').trim(),
  };
  return { dark, light };
});
console.log('Tokens:', JSON.stringify(tokens, null, 2));
const tokenOk = /^#93b4ff$/i.test(tokens.dark.blueInk);
console.log(`${tokenOk ? 'PASS' : 'FAIL'} dark --blue-ink is #93b4ff`);
if (!tokenOk) failures.push('token');

writeFileSync(
  `${OUT}/dark-mode-contrast-report.json`,
  JSON.stringify({ failures, tokens, searchSamples, lightSamples }, null, 2),
);

await browser.close();

if (failures.length) {
  console.error('\nFAILED:', failures.join(', '));
  process.exit(1);
}
console.log('\nAll dark-mode contrast checks passed.');
