#!/usr/bin/env node
import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';

const baseUrl = process.env.SITE_URL || 'https://victorxvilla.netlify.app';
const outDir = process.env.OUT_DIR || '/opt/cursor/artifacts';

async function screenshot(page, name) {
  await page.screenshot({
    path: `${outDir}/${name}`,
    fullPage: false,
  });
  console.log(`✅ ${name}`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  await page.goto(`${baseUrl}/guias/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.guias-search-input');

  const input = page.locator('.guias-search-input');

  await input.fill('visado');
  await page.waitForTimeout(800);
  await screenshot(page, 'guias-mobile-search-visado.png');

  await input.fill('');
  await input.fill('ayutaya');
  await page.waitForTimeout(800);
  await screenshot(page, 'guias-mobile-search-ayutaya.png');

  await input.fill('');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await screenshot(page, 'guias-mobile-pager.png');

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});