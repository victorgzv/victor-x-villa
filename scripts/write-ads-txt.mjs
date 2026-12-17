#!/usr/bin/env node
/**
 * Writes public/ads.txt only when PUBLIC_ADSENSE_CLIENT is set.
 * Format: google.com, pub-XXXX, DIRECT, f08c47fec0942fa0
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outPath = path.join(root, 'public', 'ads.txt');
const raw = (process.env.PUBLIC_ADSENSE_CLIENT || '').trim();

function toPubId(client) {
  if (/^ca-pub-\d{10,20}$/i.test(client)) return client.replace(/^ca-/i, '');
  if (/^pub-\d{10,20}$/i.test(client)) return client;
  return null;
}

const pubId = raw ? toPubId(raw) : null;

if (!pubId) {
  if (fs.existsSync(outPath)) {
    fs.unlinkSync(outPath);
    console.log('ads.txt: removed (PUBLIC_ADSENSE_CLIENT unset or invalid)');
  } else {
    console.log('ads.txt: skipped (PUBLIC_ADSENSE_CLIENT unset)');
  }
  process.exit(0);
}

const body = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
fs.writeFileSync(outPath, body, 'utf8');
console.log(`ads.txt: wrote ${outPath} (${pubId})`);
