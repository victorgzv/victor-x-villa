#!/usr/bin/env node
/**
 * Crawl internal links from a local or remote base URL.
 * Usage: node scripts/crawl-links.mjs [baseUrl]
 */
import { setTimeout as sleep } from 'node:timers/promises';

const base = (process.argv[2] || 'http://127.0.0.1:4321').replace(/\/$/, '');
const origin = new URL(base).origin;
const queue = [base + '/'];
const seen = new Set();
const results = [];

const EXTERNAL_SAMPLE_LIMIT = 40;
const externalChecked = new Set();

function absolutize(href, pageUrl) {
  try {
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
      return null;
    }
    const u = new URL(href, pageUrl);
    u.hash = '';
    return u;
  } catch {
    return null;
  }
}

async function headOrGet(url) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 12000);
  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'ExploraLinkCrawl/1.0' },
    });
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'user-agent': 'ExploraLinkCrawl/1.0' },
      });
    }
    return res.status;
  } catch (err) {
    return `ERR:${err?.cause?.code || err?.name || 'fail'}`;
  } finally {
    clearTimeout(t);
  }
}

while (queue.length) {
  const page = queue.shift();
  if (seen.has(page)) continue;
  seen.add(page);

  let html;
  let status;
  try {
    const res = await fetch(page, {
      headers: { 'user-agent': 'ExploraLinkCrawl/1.0' },
    });
    status = res.status;
    const type = res.headers.get('content-type') || '';
    if (!type.includes('text/html')) {
      results.push({ type: 'page', url: page, status, note: type });
      continue;
    }
    html = await res.text();
  } catch (err) {
    results.push({ type: 'page', url: page, status: `ERR:${err.message}` });
    continue;
  }

  results.push({ type: 'page', url: page, status });
  if (status >= 400) continue;

  const hrefs = [...html.matchAll(/href=["']([^"']+)["']/gi)].map((m) => m[1]);
  for (const href of hrefs) {
    const u = absolutize(href, page);
    if (!u) continue;
    if (u.origin === origin) {
      const next = u.toString();
      if (!seen.has(next) && !queue.includes(next)) {
        // Skip asset-like paths for HTML crawl expansion
        if (!/\.(png|jpe?g|webp|avif|gif|svg|ico|css|js|xml|txt|json|woff2?)$/i.test(u.pathname)) {
          queue.push(next);
        }
      }
    } else if (externalChecked.size < EXTERNAL_SAMPLE_LIMIT && !externalChecked.has(u.href)) {
      externalChecked.add(u.href);
      const st = await headOrGet(u.href);
      results.push({ type: 'external', url: u.href, status: st, from: page });
      await sleep(50);
    }
  }
}

const broken = results.filter((r) => {
  if (typeof r.status === 'string') return true;
  return r.status >= 400;
});

console.log(JSON.stringify({ base, pages: seen.size, checked: results.length, broken }, null, 2));
