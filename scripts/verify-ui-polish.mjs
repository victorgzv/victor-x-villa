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
const shotPages = ['/', '/sobre-mi/', '/guias/', '/guias/pagina/2/'];
const longPages = ['/guias/', '/privacidad/', '/terminos/'];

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

  // Pagination: 4 cards + page numbers
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/guias/`, { waitUntil: 'networkidle' });
    await dismissChrome(page);
    const listing = await page.evaluate(() => {
      const cards = document.querySelectorAll('#guides-grid .guide-card').length;
      const nums = [...document.querySelectorAll('.pagination-number')].map((el) =>
        el.textContent.trim(),
      );
      const footerH = document.querySelector('.footer')?.getBoundingClientRect().height ?? 0;
      return { cards, nums, footerH };
    });
    const cardsOk = listing.cards === 4;
    const pagesOk = listing.nums.length >= 2 && listing.nums[0] === '1';
    console.log(
      `${cardsOk ? 'PASS' : 'FAIL'} /guias/ shows ${listing.cards} cards (want 4); pages=${listing.nums.join(',')}`,
    );
    console.log(`${pagesOk ? 'PASS' : 'FAIL'} pagination controls present`);
    console.log(`INFO footer height on /guias/: ${Math.round(listing.footerH)}px`);
    if (!cardsOk || !pagesOk) failed = true;

    await page.goto(`${BASE}/guias/pagina/2/`, { waitUntil: 'networkidle' });
    await dismissChrome(page);
    const page2 = await page.evaluate(() => ({
      cards: document.querySelectorAll('#guides-grid .guide-card').length,
      active: document.querySelector('.pagination-number.active')?.textContent.trim(),
      hasPrev: !!document.querySelector('.pagination-prev'),
      hasNext: !!document.querySelector('.pagination-next'),
    }));
    const p2Ok = page2.cards === 4 && page2.active === '2' && page2.hasPrev && page2.hasNext;
    console.log(
      `${p2Ok ? 'PASS' : 'FAIL'} /guias/pagina/2/ cards=${page2.cards} active=${page2.active} prev=${page2.hasPrev} next=${page2.hasNext}`,
    );
    if (!p2Ok) failed = true;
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
