import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4321';
const OUT = '/opt/cursor/artifacts';
mkdirSync(OUT, { recursive: true });

const viewports = [
  { name: 'desktop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'mobile-390', width: 390, height: 844 },
];

const shortPages = ['/', '/sobre-mi/'];
const shotPages = [
  '/',
  '/sobre-mi/',
  '/guias/',
  '/guias/pagina/2/',
  '/guias/pagina/7/',
  '/guias/pagina/14/',
];
const longPages = ['/guias/', '/privacidad/', '/terminos/'];
const paginationCases = [
  { path: '/guias/', current: 1, expect: ['1', '2', '3', '…', '14'], cards: 4, prevDisabled: true, nextDisabled: false },
  { path: '/guias/pagina/2/', current: 2, expect: ['1', '2', '3', '…', '14'], cards: 4, prevDisabled: false, nextDisabled: false },
  { path: '/guias/pagina/7/', current: 7, expect: ['1', '…', '6', '7', '8', '…', '14'], cards: 4, prevDisabled: false, nextDisabled: false },
  // 53 guides @ 4/page → last page has the remainder (1)
  { path: '/guias/pagina/14/', current: 14, expect: ['1', '…', '12', '13', '14'], cards: 1, prevDisabled: false, nextDisabled: true },
];

function rgbOf(color) {
  const m = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function near(a, b, tol = 8) {
  return Math.abs(a - b) <= tol;
}

async function dismissChrome(page) {
  await page.evaluate(() => {
    try {
      localStorage.setItem('explora-bangkok-cookie-consent', 'rejected');
    } catch {}
    document.querySelector('.cookie-banner')?.setAttribute('hidden', '');
  });
}

async function measure(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
  await dismissChrome(page);
  await page.reload({ waitUntil: 'networkidle' });
  await dismissChrome(page);

  return page.evaluate((p) => {
    const nav = document.querySelector('.nav');
    const footer = document.querySelector('.footer');
    const section =
      p === '/'
        ? document.querySelector('.home-landing')
        : p === '/sobre-mi/'
          ? document.querySelector('.about-page')
          : document.querySelector('main > *:first-child');
    const content =
      p === '/'
        ? document.querySelector('.home-landing__inner')
        : p === '/sobre-mi/'
          ? document.querySelector('.about-content')
          : section;

    const navBottom = nav?.getBoundingClientRect().bottom ?? 0;
    const footerTop = footer?.getBoundingClientRect().top ?? window.innerHeight;
    const contentRect = content?.getBoundingClientRect();
    const gapAbove = contentRect ? contentRect.top - navBottom : null;
    const gapBelow = contentRect ? footerTop - contentRect.bottom : null;

    return {
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      bodyHeight: document.body.scrollHeight,
      gapAbove,
      gapBelow,
      sectionJustify: section ? getComputedStyle(section).justifyContent : null,
    };
  }, path);
}

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.setAttribute('data-theme', t);
    try {
      localStorage.setItem('explora-bangkok-theme', t);
    } catch {}
  }, theme);
}

function pathSlug(path) {
  if (path === '/') return 'home';
  return path.replace(/^\/+|\/+$/g, '').replace(/\//g, '-') || 'home';
}

async function main() {
  const browser = await chromium.launch();
  let failed = false;

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.name.startsWith('mobile') ? 2 : 1,
    });
    const page = await context.newPage();

    for (const path of shortPages) {
      const m = await measure(page, path);
      const okScroll = m.scrollHeight <= m.innerHeight;
      console.log(
        `${okScroll ? 'PASS' : 'FAIL'} no-scroll ${vp.name} ${path}: scrollHeight=${m.scrollHeight} innerHeight=${m.innerHeight}`,
      );
      if (!okScroll) failed = true;

      const gapsOk =
        m.gapAbove != null &&
        m.gapBelow != null &&
        m.gapAbove >= 16 &&
        m.gapBelow >= 16 &&
        Math.abs(m.gapAbove - m.gapBelow) <= 48;
      console.log(
        `${gapsOk ? 'PASS' : 'FAIL'} centered ${vp.name} ${path}: gapAbove=${Math.round(m.gapAbove)} gapBelow=${Math.round(m.gapBelow)} justify=${m.sectionJustify}`,
      );
      if (!gapsOk) failed = true;
    }

    for (const path of longPages) {
      const m = await measure(page, path);
      const ok = m.scrollHeight > m.innerHeight;
      console.log(
        `${ok ? 'PASS' : 'WARN'} allows-scroll ${vp.name} ${path}: scrollHeight=${m.scrollHeight} innerHeight=${m.innerHeight}`,
      );
      if (path === '/guias/' && vp.name.startsWith('desktop') && !ok) failed = true;
    }

    await context.close();
  }

  // Pagination: compact ellipsis window + single-line layout
  for (const vp of [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'mobile-360', width: 360, height: 800 },
  ]) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.name.startsWith('mobile') ? 2 : 1,
    });
    const page = await context.newPage();

    for (const c of paginationCases) {
      await page.goto(`${BASE}${c.path}`, { waitUntil: 'networkidle' });
      await dismissChrome(page);
      const result = await page.evaluate((expectedCurrent) => {
        const controls = document.querySelector('.pagination-controls');
        const numbers = document.querySelector('.pagination-numbers');
        const items = [...(numbers?.children || [])].map((el) => el.textContent.trim());
        const active = document.querySelector('.pagination-number.active')?.textContent.trim();
        const prev = document.querySelector('.pagination-prev');
        const next = document.querySelector('.pagination-next');
        const cards = document.querySelectorAll('#guides-grid .guide-card').length;
        const wrap =
          controls &&
          (controls.scrollHeight > controls.clientHeight + 1 ||
            getComputedStyle(controls).flexWrap === 'wrap');
        const overflowX = controls ? controls.scrollWidth > controls.clientWidth + 1 : true;
        return {
          items,
          active,
          cards,
          wrap,
          overflowX,
          prevDisabled: prev?.classList.contains('is-disabled') || prev?.getAttribute('aria-disabled') === 'true',
          nextDisabled: next?.classList.contains('is-disabled') || next?.getAttribute('aria-disabled') === 'true',
          hasPrevLink: prev?.tagName === 'A',
          hasNextLink: next?.tagName === 'A',
          expectedCurrent,
        };
      }, c.current);

      const itemsOk = result.items.join(',') === c.expect.join(',');
      const activeOk = result.active === String(c.current);
      const cardsOk = result.cards === c.cards;
      const prevOk = c.prevDisabled ? result.prevDisabled && !result.hasPrevLink : result.hasPrevLink;
      const nextOk = c.nextDisabled ? result.nextDisabled && !result.hasNextLink : result.hasNextLink;
      const lineOk = !result.wrap && !result.overflowX;
      const ok = itemsOk && activeOk && cardsOk && prevOk && nextOk && lineOk;
      console.log(
        `${ok ? 'PASS' : 'FAIL'} pagination ${vp.name} ${c.path}: items=[${result.items.join(' ')}] active=${result.active} cards=${result.cards} wrap=${result.wrap} overflowX=${result.overflowX} prevDisabled=${result.prevDisabled} nextDisabled=${result.nextDisabled}`,
      );
      if (!ok) failed = true;
    }

    await context.close();
  }

  // Screenshots + dark-mode blue check
  for (const theme of ['light', 'dark']) {
    for (const vp of [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile', width: 390, height: 844 },
    ]) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.name === 'mobile' ? 2 : 1,
        colorScheme: theme === 'dark' ? 'dark' : 'light',
      });
      const page = await context.newPage();

      for (const path of shotPages) {
        await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
        await dismissChrome(page);
        await setTheme(page, theme);
        await page.waitForTimeout(150);

        const file = `${OUT}/ui-polish-${pathSlug(path)}-${vp.name}-${theme}.png`;
        await page.screenshot({ path: file, fullPage: false });
        console.log(`SHOT ${file}`);

        if (path === '/guias/' && theme === 'dark') {
          const colors = await page.evaluate(() => {
            const caps = document.querySelector('.guides-header .caps, .caps');
            const btn = document.querySelector('.guide-card .btn, .btn:not(.btn-primary)');
            const cs = (el) => (el ? getComputedStyle(el).color : null);
            return {
              caps: cs(caps),
              btn: cs(btn),
              blueInk: getComputedStyle(document.documentElement).getPropertyValue('--blue-ink').trim(),
              blue: getComputedStyle(document.documentElement).getPropertyValue('--blue').trim(),
            };
          });

          const expected = [147, 180, 255];
          const capsRgb = rgbOf(colors.caps);
          const btnRgb = rgbOf(colors.btn);
          const capsOk = capsRgb && expected.every((v, i) => near(capsRgb[i], v));
          const btnOk = btnRgb && expected.every((v, i) => near(btnRgb[i], v));
          console.log('DARK blue check:', colors);
          console.log(`${capsOk ? 'PASS' : 'FAIL'} PUBLICACIONES caps uses --blue-ink #93b4ff`);
          console.log(`${btnOk ? 'PASS' : 'FAIL'} LEER button uses --blue-ink #93b4ff`);
          if (!capsOk || !btnOk) failed = true;
          if (colors.blueInk.toLowerCase() !== '#93b4ff') failed = true;
          if (colors.blue.toLowerCase() !== '#2457d6') failed = true;
        }
      }

      await context.close();
    }
  }

  await browser.close();
  if (failed) {
    console.error('\n❌ Verification failed');
    process.exit(1);
  }
  console.log('\n✅ Verification passed');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
