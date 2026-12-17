#!/usr/bin/env -S node --experimental-strip-types
/**
 * Verify reels carousel layout and guide-only search results on built dist.
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';
import {
  guideUrlKey,
  pagefindSearchQuery,
  PAGEFIND_GUIDE_TYPE_FILTERS,
  rankPagefindGuideHits,
} from '../src/scripts/guias-search.ts';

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
  theme,
}) {
  await page.goto(`http://127.0.0.1:${PORT}/guias/`, { waitUntil: 'networkidle' });
  if (theme) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  }
  await page.locator('.guias-search-input').fill(query);
  await page.waitForTimeout(700);

  const reelsVisible = await page.locator('[data-reels-section]').isVisible();
  const cards = page.locator('.reel-card');
  const reelCount = await cards.count();
  const pillCount = await page.locator('.reel-instagram-badge').count();
  const instagramInGuides = await page.locator('a.guias-search-card[href*="instagram.com"]').count();
  const countText = (await page.locator('[data-results-count]').textContent())?.trim() ?? '';
  const emptyVisible = await page.locator('[data-empty-state]').isVisible();
  const emptyText = (await page.locator('[data-empty-state]').textContent())?.trim() ?? '';
  const reelsExpanded =
    (await page.locator('[data-reels-toggle]').getAttribute('aria-expanded')) === 'true';
  const reelsBodyVisible = await page.locator('[data-reels-body]').isVisible();

  // Matching reels must open by default so covers/titles are immediately visible.
  if (reelCount > 0) {
    if (!reelsExpanded || !reelsBodyVisible) {
      throw new Error(
        `${query}: expected reels section expanded by default (aria-expanded=${reelsExpanded}, bodyVisible=${reelsBodyVisible})`,
      );
    }
  }

  if (reelsVisible && reelsBodyVisible) {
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

  // Soft empty copy when reels matched but written guides did not.
  if (reelCount > 0 && emptyVisible) {
    if (!/No hay guías escritas/i.test(emptyText) || /No hay publicaciones para/i.test(emptyText)) {
      throw new Error(
        `${query}: expected soft empty note for guides-only miss, got "${emptyText}"`,
      );
    }
    const softClass = await page.locator('[data-empty-state]').evaluate((el) =>
      el.classList.contains('guias-search-empty--soft'),
    );
    if (!softClass) {
      throw new Error(`${query}: soft empty state missing guias-search-empty--soft class`);
    }
  }
  if (reelCount === 0 && emptyVisible && /No hay guías escritas/i.test(emptyText)) {
    throw new Error(`${query}: harsh empty state should be used when no reels match`);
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

  return {
    query,
    reelCount,
    scrollInfo,
    instagramInGuides,
    countText,
    emptyVisible,
    emptyText,
    reelsExpanded,
    arrows,
    peek,
  };
}

/** Guides-only Pagefind pipeline (same ranking as live UI, without reels row). */
async function guidesOnlyBaselineUrls(page, query, guidesByUrl) {
  const pagefindQuery = pagefindSearchQuery(query);
  const filterJson = JSON.stringify(PAGEFIND_GUIDE_TYPE_FILTERS);
  const rawHits = await page.evaluate(
    async ({ pq, filters }) => {
      const m = await import('/_pagefind/pagefind.js');
      await m.init();
      const resp = await m.search(pq, { filters: JSON.parse(filters) });
      return Promise.all(resp.results.map((r) => r.data()));
    },
    { pq: pagefindQuery, filters: filterJson },
  );
  return rankPagefindGuideHits(rawHits, query, guidesByUrl).map((g) => guideUrlKey(g.url));
}

async function uiGuideUrls(page) {
  const urls = await page.locator('a.guias-search-card').evaluateAll((links) =>
    links.map((a) => a.getAttribute('href') ?? '').map((u) => u.replace(/\/$/, '')),
  );
  return [...new Set(urls)].sort();
}

async function assertGuidesMatchGuidesOnlyBaseline(page, query, guidesByUrl, { expectGuidesMin = 1, shotName } = {}) {
  await page.goto(`http://127.0.0.1:${PORT}/guias/`, { waitUntil: 'networkidle' });
  await page.locator('.guias-search-input').fill(query);
  await page.waitForTimeout(800);

  const emptyVisible = await page.locator('[data-empty-state]').isVisible();
  const instagramInGuides = await page.locator('a.guias-search-card[href*="instagram.com"]').count();
  if (instagramInGuides > 0) {
    throw new Error(`${query}: guías must not include Instagram links`);
  }

  const uiUrls = await uiGuideUrls(page);
  if (uiUrls.length < expectGuidesMin) {
    throw new Error(
      `${query}: expected >= ${expectGuidesMin} guides in UI, got ${uiUrls.length} (empty=${emptyVisible})`,
    );
  }

  const baseline = (await guidesOnlyBaselineUrls(page, query, guidesByUrl)).sort();
  if (JSON.stringify(uiUrls) !== JSON.stringify(baseline)) {
    throw new Error(
      `${query}: UI guide URLs differ from guides-only baseline.\nUI: ${uiUrls.join(', ')}\nBaseline: ${baseline.join(', ')}`,
    );
  }

  const reelCount = await page.locator('.reel-card').count();
  if (shotName && reelCount > 0) {
    const reelsShot = page.locator('[data-reels-section]');
    if (await reelsShot.isVisible()) {
      await reelsShot.screenshot({ path: join(SHOTS, shotName) });
    }
  }

  return { uiUrls, reelCount };
}

mkdirSync(SHOTS, { recursive: true });
const guidesIndex = JSON.parse(readFileSync(join(ROOT, 'public/guides-search-index.json'), 'utf-8'));
const guidesByUrl = new Map(guidesIndex.map((g) => [guideUrlKey(g.url), g]));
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

    for (const query of ['aeropuerto', 'visado', 'ayutaya', 'bangkok']) {
      const shot =
        query === 'aeropuerto' ? 'reels-search-aeropuerto-desktop.png' : null;
      const minGuides = query === 'bangkok' ? 3 : 1;
      const { reelCount } = await assertGuidesMatchGuidesOnlyBaseline(page, query, guidesByUrl, {
        expectGuidesMin: minGuides,
        shotName: shot,
      });
      if (query === 'aeropuerto' && reelCount < 1) {
        throw new Error('aeropuerto: expected matching reels in addition to guides');
      }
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

  for (const q of ['vino', 'gran monte', 'granmonte']) {
    const result = await assertQuery(page, q, {
      expectReelsMin: 1,
      expectGuides: false,
      expectArrows: 'hidden-mobile',
      shotName: `reels-search-${q.replace(/\s+/g, '-')}-mobile.png`,
    });
    if (!result.reelsExpanded) {
      throw new Error(`${q} mobile: reels should be expanded by default`);
    }
  }

  // Toggle still collapses after default expand.
  await page.goto(`http://127.0.0.1:${PORT}/guias/`, { waitUntil: 'networkidle' });
  await page.locator('.guias-search-input').fill('vino');
  await page.waitForTimeout(700);
  await page.locator('[data-reels-toggle]').click();
  const collapsed =
    (await page.locator('[data-reels-toggle]').getAttribute('aria-expanded')) === 'false';
  const bodyHidden = await page.locator('[data-reels-body]').isHidden();
  if (!collapsed || !bodyHidden) {
    throw new Error('vino mobile: collapse toggle should hide reels body');
  }

  await page.close();
}

{
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  for (const theme of ['light', 'dark']) {
    for (const q of ['vino', 'gran monte', 'granmonte']) {
      const result = await assertQuery(page, q, {
        expectReelsMin: 1,
        expectGuides: false,
        theme,
        shotName: `reels-search-${q.replace(/\s+/g, '-')}-${theme}-desktop.png`,
      });
      if (!result.reelsExpanded) {
        throw new Error(`${q} ${theme} desktop: reels should be expanded by default`);
      }
      if (q === 'vino' && !result.emptyVisible) {
        throw new Error('vino: expected soft empty guides note when only reels match');
      }
    }
  }
  await page.close();
}

await browser.close();
server.close();
console.log('✅ Reels search UI verification passed');