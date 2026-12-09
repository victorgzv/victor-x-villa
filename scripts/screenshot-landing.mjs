import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.LANDING_SCREENSHOT_URL || 'http://localhost:8888';
const OUT = join(process.cwd(), 'docs/screenshots/landing');
const ARTIFACTS = '/opt/cursor/artifacts';

async function hideNetlifyChrome(page) {
  await page.addStyleTag({
    content: `
      [data-netlify-deploy-id], iframe[title="Netlify Drawer"] {
        display: none !important;
        pointer-events: none !important;
      }
    `,
  });
}

async function openPanel(page) {
  await hideNetlifyChrome(page);
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('explora:open-chat'));
  });
  await page.waitForSelector('.tb-chat.is-open', { timeout: 10000 });
}

async function shot(page, name) {
  const destDocs = join(OUT, `${name}.png`);
  const destArt = join(ARTIFACTS, `${name}.png`);
  await page.screenshot({ path: destDocs, fullPage: false });
  await page.screenshot({ path: destArt, fullPage: false });
  console.log('saved', name);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await mkdir(ARTIFACTS, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.tb-shell__fab', { timeout: 20000 });
    await hideNetlifyChrome(page);
    await page.waitForTimeout(400);
    await shot(page, 'landing-desktop-light');

    await openPanel(page);
    await page.waitForTimeout(400);
    await shot(page, 'landing-desktop-panel');
    await page.close();
  }

  {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.tb-shell__fab', { timeout: 20000 });
    await hideNetlifyChrome(page);
    await page.waitForTimeout(400);
    await shot(page, 'landing-mobile');

    await openPanel(page);
    await page.waitForTimeout(400);
    await shot(page, 'landing-mobile-panel');
    await page.close();
  }

  await browser.close();
  console.log('done');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
