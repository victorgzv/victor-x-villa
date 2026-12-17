#!/usr/bin/env node
/**
 * Focused verification for /guias/ search:
 * - matching Reels expand by default
 * - soft empty note when only Reels match
 * - gran monte / granmonte / vino on mobile + desktop, light + dark
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const SHOTS = join(ROOT, 'docs/screenshots');
const PORT = 4177;

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.pf_meta': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_filter': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.wasm': 'application/wasm',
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

async function search(page, query, theme) {
  await page.goto(`http://127.0.0.1:${PORT}/guias/`, { waitUntil: 'networkidle' });
  if (theme) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  }
  await page.locator('.guias-search-input').fill(query);
  await page.waitForTimeout(800);

  const reelCount = await page.locator('.reel-card').count();
  const guideCount = await page.locator('a.guias-search-card').count();
  const expanded = (await page.locator('[data-reels-toggle]').getAttribute('aria-expanded')) === 'true';
  const bodyVisible = await page.locator('[data-reels-body]').isVisible();
  const emptyVisible = await page.locator('[data-empty-state]').isVisible();
  const emptyText = ((await page.locator('[data-empty-state]').textContent()) || '').trim();
  const soft = await page.locator('[data-empty-state]').evaluate((el) =>
    el.classList.contains('guias-search-empty--soft'),
  );

  return { reelCount, guideCount, expanded, bodyVisible, emptyVisible, emptyText, soft };
}

mkdirSync(SHOTS, { recursive: true });
const server = await startStaticServer();
const browser = await chromium.launch();
const failures = [];

try {
  for (const [viewport, label] of [
    [{ width: 390, height: 844 }, 'mobile'],
    [{ width: 1280, height: 800 }, 'desktop'],
  ]) {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport });
      for (const q of ['vino', 'gran monte', 'granmonte']) {
        const r = await search(page, q, theme);
        const shot = join(
          SHOTS,
          `guias-fix-${q.replace(/\s+/g, '-')}-${theme}-${label}.png`,
        );
        await page.locator('.guias-search-panel').screenshot({ path: shot });

        if (r.reelCount < 1) failures.push(`${q} ${theme} ${label}: expected reels, got 0`);
        if (!r.expanded || !r.bodyVisible) {
          failures.push(`${q} ${theme} ${label}: reels not expanded by default`);
        }
        if (q === 'vino') {
          if (r.guideCount !== 0) {
            failures.push(`vino ${theme} ${label}: expected 0 guides, got ${r.guideCount}`);
          }
          if (!r.emptyVisible || !r.soft || !/No hay guías escritas/i.test(r.emptyText)) {
            failures.push(
              `vino ${theme} ${label}: expected soft empty note, got "${r.emptyText}" soft=${r.soft}`,
            );
          }
          if (/No hay publicaciones para/i.test(r.emptyText)) {
            failures.push(`vino ${theme} ${label}: harsh empty copy still shown`);
          }
        }
        console.log(
          `✓ ${q} ${theme} ${label}: reels=${r.reelCount} guides=${r.guideCount} expanded=${r.expanded}`,
        );
      }

      // Collapse toggle still works.
      await search(page, 'vino', theme);
      await page.locator('[data-reels-toggle]').click();
      const collapsed =
        (await page.locator('[data-reels-toggle]').getAttribute('aria-expanded')) === 'false';
      const bodyHidden = await page.locator('[data-reels-body]').isHidden();
      if (!collapsed || !bodyHidden) {
        failures.push(`vino ${theme} ${label}: collapse toggle failed`);
      } else {
        console.log(`✓ vino ${theme} ${label}: collapse toggle works`);
      }

      // Both zero → harsh empty.
      const none = await search(page, 'zzzznotarealqueryxyz', theme);
      if (
        none.reelCount !== 0 ||
        !none.emptyVisible ||
        none.soft ||
        !/No hay publicaciones para/i.test(none.emptyText)
      ) {
        failures.push(
          `zero-results ${theme} ${label}: expected harsh empty, got "${none.emptyText}" soft=${none.soft}`,
        );
      } else {
        console.log(`✓ zero-results ${theme} ${label}: harsh empty kept`);
      }

      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error('\nFailures:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}

console.log('\n✅ guias reels search fix verified');
