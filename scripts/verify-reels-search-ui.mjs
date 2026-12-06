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

function rectsOverlap(a, b) {
  return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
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

async function trackPeekState(page) {
  return page.locator('[data-reels-grid]').evaluate((trackEl) => {
    const trackRect = trackEl.getBoundingClientRect();
    const cards = [...trackEl.querySelectorAll('.reel-card')];
    const overflows = trackEl.scrollWidth > trackEl.clientWidth + 1;
    if (!overflows) {
      return { overflows: false, hasPartialCard: false };
    }
    const hasPartialCard = cards.some((card) => {
      const r = card.getBoundingClientRect();
      const inside = r.right > trackRect.left && r.left < trackRect.right;
      if (!inside) return false;
      const clipped = r.right > trackRect.right + 1 || r.left < trackRect.left - 1;
      return clipped;
    });
    return { overflows: true, hasPartialCard };
  });
}

async function assertArrowsDoNotOverlapCards(page) {
  const overlaps = await page.evaluate(() => {
    const trackEl = document.querySelector('[data-reels-grid]');
    if (!trackEl) return false;
    const trackRect = trackEl.getBoundingClientRect();
    const clipToTrack = (rect) => {
      const left = Math.max(rect.left, trackRect.left);
      const right = Math.min(rect.right, trackRect.right);
      const top = Math.max(rect.top, trackRect.top);
      const bottom = Math.min(rect.bottom, trackRect.bottom);
      if (right <= left || bottom <= top) return null;
      return { left, right, top, bottom };
    };
    const visibleCards = [...document.querySelectorAll('.reel-card')]
      .map((el) => clipToTrack(el.getBoundingClientRect()))
      .filter(Boolean);
    const arrows = [...document.querySelectorAll('[data-reels-prev], [data-reels-next]')]
      .filter((el) => !el.hidden)
      .map((el) => el.getBoundingClientRect());
    for (const arrow of arrows) {
      for (const card of visibleCards) {
        const overlap = !(
          arrow.right <= card.left ||
          arrow.left >= card.right ||
          arrow.bottom <= card.top ||
          arrow.top >= card.bottom
        );
        if (overlap) return true;
      }
    }
    return false;
  });
  if (overlaps) {
    throw new Error('Visible carousel arrows overlap visible reel card bounds');
  }
}

async function assertQuery(page, query, {
  expectReelsMin = 1,
  expectGuides = false,
  expectGuidesEmpty = false,
  shotName,
  expectArrows,
  expectMobilePeek,
}) {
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

  const peek = await trackPeekState(page);

  if (reelCount < expectReelsMin) {
    throw new Error(`${query}: expected >= ${expectReelsMin} reels, got ${reelCount}`);
  }
  if (expectReelsMin === 0 && reelCount > 0) {
    throw new Error(`${query}: expected 0 reels, got ${reelCount}`);
  }
  if (pillCount !== 0) {
    throw new Error(`${query}: expected no Instagram pills on cards, got ${pillCount}`);
  }
  if (instagramInGuides > 0) {
    throw new Error(`${query}: ${instagramInGuides} instagram links in Guías section`);
  }
  if (expectGuides) {
    if (instagramInGuides > 0 || emptyVisible) {
      throw new Error(`${query}: expected guide hits`);
    }
  }
  if (expectGuidesEmpty && !emptyVisible && countText) {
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
    await assertArrowsDoNotOverlapCards(page);
  }
  if (expectArrows === 'hidden-mobile') {
    if (arrows.prevVisible || arrows.nextVisible) {
      throw new Error(`${query}: mobile must not show carousel arrows`);
    }
  }

  if (expectMobilePeek && peek.overflows && !peek.hasPartialCard) {
    throw new Error(`${query}: expected a partially clipped card for swipe affordance`);
  }

  if (shotName) {
    const reelsShot = page.locator('[data-reels-section]');
    if (await reelsShot.isVisible()) {
      await reelsShot.screenshot({ path: join(SHOTS, shotName) });
    } else {
      await page.locator('.guias-search-panel').screenshot({ path: join(SHOTS, shotName) });
    }
  }

  return { query, reelCount, scrollInfo, instagramInGuides, countText, emptyVisible, arrows, peek };
}

mkdirSync(SHOTS, { recursive: true });
const server = await startStaticServer();
const browser = await chromium.launch();

for (const [viewport, suffix] of [
  [{ width: 1024, height: 768 }, '1024'],
  [{ width: 1280, height: 800 }, 'desktop'],
]) {
  const page = await browser.newPage({ viewport });
  const bangkok = await assertQuery(page, 'Bangkok', {
    expectReelsMin: 5,
    expectGuides: false,
    shotName: suffix === 'desktop' ? 'reels-search-bangkok-desktop.png' : null,
    expectArrows: suffix === 'desktop' ? 'next-only-at-start' : undefined,
  });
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

  if (suffix === 'desktop') {
    const cnyQueries = [
      'Año Nuevo Chino Bangkok',
      'ano nuevo chino bangkok',
      'chino bangkok año nuevo',
      'Año Nuevo Chino en Bangkok',
    ];
    const sets = [];
    for (const q of cnyQueries) {
      const result = await assertQuery(page, q, {
        expectReelsMin: 1,
        expectGuides: false,
        expectArrows: 'none',
      });
      sets.push(
        await page.locator('.reel-card').evaluateAll((els) =>
          els.map((el) => el.getAttribute('href')).sort(),
        ),
      );
    }
    for (let i = 1; i < sets.length; i++) {
      if (JSON.stringify(sets[i]) !== JSON.stringify(sets[0])) {
        throw new Error('CNY query variants should return the same reel set');
      }
    }
    await assertQuery(page, 'vacunas', {
      expectReelsMin: 0,
      shotName: 'reels-search-vacunas-desktop.png',
    });
    const reelsSectionHidden = await page.locator('[data-reels-section]').isHidden();
    if (!reelsSectionHidden) {
      const n = await page.locator('.reel-card').count();
      if (n > 0) throw new Error(`vacunas should return 0 reels, got ${n}`);
    }

    for (const [q, min, max] of [
      ['ayutaya', 6, 8],
      ['visado', 7, 9],
    ]) {
      await page.goto(`http://127.0.0.1:${PORT}/guias/`, { waitUntil: 'networkidle' });
      await page.locator('.guias-search-input').fill(q);
      await page.waitForTimeout(700);
      const countText = (await page.locator('[data-results-count]').textContent())?.trim() ?? '';
      const match = countText.match(/^(\d+)/);
      const guideCount = match ? Number(match[1]) : 0;
      if (guideCount < min || guideCount > max) {
        throw new Error(`${q}: expected ~${min}-${max} guides, got ${guideCount} ("${countText}")`);
      }
    }
  }

  await page.close();
}

{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const bangkokMobile = await assertQuery(page, 'Bangkok', {
    expectReelsMin: 5,
    expectGuides: false,
    shotName: 'reels-search-bangkok-mobile.png',
    expectArrows: 'hidden-mobile',
    expectMobilePeek: true,
  });
  if (!bangkokMobile.peek.overflows) {
    throw new Error('Bangkok mobile: track should overflow for peek affordance');
  }
  await assertQuery(page, 'sandwich', {
    expectReelsMin: 1,
    expectGuides: false,
    shotName: 'reels-search-sandwich-mobile.png',
    expectArrows: 'hidden-mobile',
  });
  await page.close();
}

await browser.close();
server.close();
console.log('✅ Reels search UI verification passed');