#!/usr/bin/env node
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, mkdirSync } from 'fs';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const OUT_DIR = join(ROOT, 'docs/screenshots');
const PORT = 4173;
const QUERY = 'Sukhumvit';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let path = req.url?.split('?')[0] ?? '/';
      if (path.endsWith('/')) path += 'index.html';
      const filePath = join(DIST, path);
      try {
        const body = readFileSync(filePath);
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(body);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(PORT, () => resolve(server));
  });
}

async function capture(viewport, filename) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport });
  await page.goto(`http://127.0.0.1:${PORT}/guias/`, { waitUntil: 'networkidle' });
  await page.locator('.guias-search-input').fill(QUERY);
  await page.waitForTimeout(700);
  await page.locator('[data-reels-section]').waitFor({ state: 'visible' });
  const panel = page.locator('.guias-search-panel');
  await panel.screenshot({ path: join(OUT_DIR, filename) });
  await browser.close();
}

mkdirSync(OUT_DIR, { recursive: true });
const server = await startStaticServer();
await capture({ width: 390, height: 844 }, 'reels-search-mobile.png');
await capture({ width: 1024, height: 768 }, 'reels-search-desktop-1024.png');
await capture({ width: 1280, height: 800 }, 'reels-search-desktop.png');
server.close();
console.log('✅ Screenshots saved to docs/screenshots/');