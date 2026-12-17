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
const shotPages = ['/', '/sobre-mi/', '/guias/'];
const longPages = ['/guias/', '/privacidad/', '/terminos/'];

function rgbOf(color) {
  const m = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function near(a, b, tol = 8) {
  return Math.abs(a - b) <= tol;
}

async function measure(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
  // Dismiss cookie banner so it doesn't affect layout perception
  await page.evaluate(() => {
    try {
      localStorage.setItem('explora-bangkok-cookie-consent', 'rejected');
    } catch {}
    document.querySelector('[data-cookie-banner]')?.setAttribute('hidden', '');
    document.querySelector('.cookie-banner')?.setAttribute('hidden', '');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => {
    document.querySelector('.cookie-banner')?.setAttribute('hidden', '');
  });

  return page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
    bodyHeight: document.body.scrollHeight,
  }));
}

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.setAttribute('data-theme', t);
    try {
      localStorage.setItem('explora-bangkok-theme', t);
    } catch {}
  }, theme);
}

async function main() {
  const browser = await chromium.launch();
  const results = [];
  let failed = false;

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.name.startsWith('mobile') ? 2 : 1,
    });
    const page = await context.newPage();

    for (const path of shortPages) {
      const m = await measure(page, path);
      const ok = m.scrollHeight <= m.innerHeight;
      const row = {
        check: 'no-scroll',
        viewport: vp.name,
        path,
        ...m,
        ok,
      };
      results.push(row);
      console.log(
        `${ok ? 'PASS' : 'FAIL'} no-scroll ${vp.name} ${path}: scrollHeight=${m.scrollHeight} innerHeight=${m.innerHeight}`,
      );
      if (!ok) failed = true;
    }

    // Longer pages should still be allowed to scroll
    for (const path of longPages) {
      const m = await measure(page, path);
      const ok = m.scrollHeight > m.innerHeight;
      results.push({ check: 'allows-scroll', viewport: vp.name, path, ...m, ok });
      console.log(
        `${ok ? 'PASS' : 'WARN'} allows-scroll ${vp.name} ${path}: scrollHeight=${m.scrollHeight} innerHeight=${m.innerHeight}`,
      );
      // Only fail if guias somehow doesn't scroll on desktop (content-heavy)
      if (path === '/guias/' && vp.name.startsWith('desktop') && !ok) failed = true;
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
        await page.evaluate(() => {
          try {
            localStorage.setItem('explora-bangkok-cookie-consent', 'rejected');
          } catch {}
          document.querySelector('.cookie-banner')?.setAttribute('hidden', '');
        });
        await setTheme(page, theme);
        await page.waitForTimeout(150);

        const slug = path === '/' ? 'home' : path.replace(/\//g, '').replace(/-$/, '') || 'home';
        const file = `${OUT}/ui-polish-${slug}-${vp.name}-${theme}.png`;
        await page.screenshot({ path: file, fullPage: false });
        console.log(`SHOT ${file}`);

        if (path === '/guias/' && theme === 'dark') {
          const colors = await page.evaluate(() => {
            const caps = document.querySelector('.guides-header .caps, .caps');
            const btn = document.querySelector('.guide-card .btn, .btn:not(.btn-primary)');
            const cs = (el) => (el ? getComputedStyle(el).color : null);
            const bc = (el) => (el ? getComputedStyle(el).borderColor : null);
            return {
              caps: cs(caps),
              btn: cs(btn),
              btnBorder: bc(btn),
              blueInk: getComputedStyle(document.documentElement).getPropertyValue('--blue-ink').trim(),
              blue: getComputedStyle(document.documentElement).getPropertyValue('--blue').trim(),
            };
          });

          const expected = [147, 180, 255]; // #93b4ff
          const capsRgb = rgbOf(colors.caps);
          const btnRgb = rgbOf(colors.btn);
          const capsOk = capsRgb && expected.every((v, i) => near(capsRgb[i], v));
          const btnOk = btnRgb && expected.every((v, i) => near(btnRgb[i], v));
          console.log('DARK blue check:', colors);
          console.log(`${capsOk ? 'PASS' : 'FAIL'} PUBLICACIONES caps uses --blue-ink #93b4ff`);
          console.log(`${btnOk ? 'PASS' : 'FAIL'} LEER button uses --blue-ink #93b4ff`);
          if (!capsOk || !btnOk) failed = true;
          if (colors.blueInk.toLowerCase() !== '#93b4ff') {
            console.log(`FAIL --blue-ink token is ${colors.blueInk}, expected #93b4ff`);
            failed = true;
          }
          if (colors.blue.toLowerCase() !== '#2457d6') {
            console.log(`FAIL --blue fill token is ${colors.blue}, expected #2457D6`);
            failed = true;
          }
        }
      }

      await context.close();
    }
  }

  await browser.close();
  console.log('\nSummary rows:', results.length);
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
