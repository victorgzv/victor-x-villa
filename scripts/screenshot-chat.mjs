import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.CHAT_SCREENSHOT_URL || 'http://localhost:8888';
const OUT = join(process.cwd(), 'docs/screenshots/chat');
const ARTIFACTS = '/opt/cursor/artifacts';

async function shot(page, name) {
  const destDocs = join(OUT, `${name}.png`);
  const destArt = join(ARTIFACTS, `${name}.png`);
  await page.screenshot({ path: destDocs, fullPage: false });
  await page.screenshot({ path: destArt, fullPage: false });
  console.log('saved', name);
}

async function prepareChat(page, { dark = false, triggerError = false } = {}) {
  await page.goto(`${BASE}/#planificador`, { waitUntil: 'networkidle' });
  await page.locator('#planificador').scrollIntoViewIfNeeded();
  await page.waitForSelector('.tb-chat', { timeout: 15000 });

  if (dark) {
    const themeBtn = page.locator('.tb-chat__icon-btn').first();
    await themeBtn.click();
    await page.waitForSelector('.tb-chat--dark', { timeout: 5000 });
  }

  if (triggerError) {
    await page.fill('#tb-chat-input', '3 días en Bangkok, ¿qué hago?');
    await page.click('.tb-chat__send');
    await page.waitForSelector('.tb-chat__error', { timeout: 15000 });
  }

  // Give layout a beat to settle
  await page.waitForTimeout(400);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await mkdir(ARTIFACTS, { recursive: true });

  const browser = await chromium.launch({ headless: true });

  // Desktop light
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await prepareChat(page, { dark: false });
    await shot(page, 'chat-desktop-light');
    await page.close();
  }

  // Desktop dark
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await prepareChat(page, { dark: true });
    await shot(page, 'chat-desktop-dark');
    await page.close();
  }

  // Mobile light
  {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await prepareChat(page, { dark: false });
    await shot(page, 'chat-mobile-light');
    await page.close();
  }

  // Mobile dark
  {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await prepareChat(page, { dark: true });
    await shot(page, 'chat-mobile-dark');
    await page.close();
  }

  // Error state (missing key) — desktop light
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await prepareChat(page, { dark: false, triggerError: true });
    await shot(page, 'chat-desktop-missing-key-error');
    await page.close();
  }

  await browser.close();
  console.log('done');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
