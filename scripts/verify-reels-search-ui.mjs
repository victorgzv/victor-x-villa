#!/usr/bin/env node
/**
 * Verify reels carousel layout and guide-only search results on built dist.
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const SHOTS = join(ROOT, 'docs/screenshots');
const PORT = 4173;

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

async function reelsArrowState(page) {
  const prev = page.locator('[data-reels-prev]');
  const next = page.locator('[data-reels-next]');
  return {
    prevVisible: await prev.isVisible(),
    nextVisible: await next.isVisible(),
    prevHidden: await prev.evaluate((el) => el.hidden),
    nextHidden: await next.evaluate((el) => el.hidden),
  };
}

async function assertQuery(page, query, { expectReelsMin = 1, expectGuides = false, shotName, expectArrows }) {
  await page.goto(`http://127.0.0.1:${PORT}/guias/`, { waitUntil: 'networkidle' });
  await page.locator('.guias-search-input').fill(query);
  await page.waitForTimeout(700);

  const reelsVisible = await page.locator('[data-reels-section]').isVisible();
  const cards = page.locator('.reel-card');
  const reelCount = await cards.count();
  const pillCount = await page.locator('.reel-instagram-badge').count();
  const instagramInGuides = await page.locator('a.guias-search-card[href*="instagram.com"]').count();
  const countText = (await page.locator('[data-results-count]').textContent())?.trim() ?? '';
  const emptyVisible = await page.locator('[data-empty-state]').isVisible();

  if (reelsVisible) {
    const offsets = await cards.evaluateAll((els) => els.map((el) => el.offsetTop));
    const uniqueTops = new Set(offsets);
    if (uniqueTops.size !== 1) {
      throw new Error(`${query}: reels not in a single row (tops: ${[...uniqueTops].join(', ')})`);
    }
  }

  const track = page.locator('[data-reels-grid]');
  const scrollInfo =
    reelCount > 0
      ? await track.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }))
      : { scrollWidth: 0, clientWidth: 0 };

  if (reelCount < expectReelsMin) {
    throw new Error(`${query}: expected >= ${expectReelsMin} reels, got ${reelCount}`);
  }
  if (pillCount !== reelCount) {
    throw new Error(`${query}: expected ${reelCount} Instagram pills, got ${pillCount}`);
  }
  if (instagramInGuides > 0) {
    throw new Error(`${query}: ${instagramInGuides} instagram links in Guías section`);
  }
  if (expectGuides) {
    if (instagramInGuides > 0 || emptyVisible) {
      throw new Error(`${query}: expected guide hits`);
    }
  } else if (!emptyVisible && countText) {
    throw new Error(`${query}: expected empty Guías state, got "${countText}"`);
  }

  const arrows = await reelsArrowState(page);
  if (expectArrows === 'none') {
    if (arrows.prevVisible || arrows.nextVisible) {
      throw new Error(`${query}: expected no visible arrows, got ${JSON.stringify(arrows)}`);
    }
  }
  if (expectArrows === 'next-only-at-start') {
    if (arrows.prevVisible) {
      throw new Error(`${query}: prev should be hidden at scroll start`);
    }
    if (!arrows.nextVisible) {
      throw new Error(`${query}: next should be visible when track overflows`);
    }
  }

  if (shotName) {
    await page.locator('.guias-search-panel').screenshot({ path: join(SHOTS, shotName) });
  }

  return { query, reelCount, scrollInfo, instagramInGuides, countText, emptyVisible, arrows };
}

mkdirSync(SHOTS, { recursive: true });
const server = await startStaticServer();
const browser = await chromium.launch();

for (const [viewport, suffix] of [
  [{ width: 390, height: 844 }, 'mobile'],
  [{ width: 1024, height: 768 }, '1024'],
  [{ width: 1280, height: 800 }, 'desktop'],
]) {
  const page = await browser.newPage({ viewport });
  const bangkokOpts = {
    expectReelsMin: 5,
    expectGuides: false,
    shotName: suffix === 'desktop' ? 'reels-search-bangkok-desktop.png' : null,
    expectArrows: suffix === 'desktop' ? 'next-only-at-start' : undefined,
  };
  const bangkok = await assertQuery(page, 'Bangkok', bangkokOpts);
  if (bangkok.scrollInfo.scrollWidth <= bangkok.scrollInfo.clientWidth + 1) {
    throw new Error(`Bangkok @ ${suffix}: track should scroll (${JSON.stringify(bangkok.scrollInfo)})`);
  }
  await assertQuery(page, 'SANDWICH', {
    expectReelsMin: 1,
    expectGuides: false,
    shotName: suffix === 'desktop' ? 'reels-search-sandwich-desktop.png' : null,
    expectArrows: suffix === 'desktop' ? 'none' : undefined,
  });
  await assertQuery(page, 'sandwich', { expectReelsMin: 1, expectGuides: false });
  await assertQuery(page, 'Sukhumvit', { expectReelsMin: 1, expectGuides: false });
  await assertQuery(page, '7-Eleven', { expectReelsMin: 1, expectGuides: false });
  await page.close();
}

await browser.close();
server.close();
console.log('✅ Reels search UI verification passed');