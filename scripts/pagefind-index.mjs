#!/usr/bin/env node
/**
 * Build Pagefind index for the static site plus Instagram reel custom records.
 * Must not overwrite the site index — combine dist HTML + reels in one write.
 */

import { createIndex } from 'pagefind';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { isExcludedReelRecord } from './reel-exclusions.mjs';

const DIST = 'dist';
const PAGEFIND_DIR = join(DIST, '_pagefind');
const REELS_DIR = 'src/content/reels';

function asString(value) {
  if (value == null) return '';
  return String(value).trim();
}

function truncateText(text, maxLength) {
  if (!text || maxLength <= 0) return '';
  const chars = [...text];
  if (chars.length <= maxLength) return text;
  return chars.slice(0, maxLength).join('');
}

function normalizeReel(raw) {
  return {
    id: asString(raw.id),
    permalink: asString(raw.permalink),
    caption: asString(raw.caption),
    transcript: asString(raw.transcript),
    thumbnailPath: asString(raw.thumbnailPath),
  };
}

async function indexReels(index) {
  const reelFiles = await readdir(REELS_DIR).catch(() => []);
  const jsonFiles = reelFiles.filter((f) => f.endsWith('.json'));

  let indexedCount = 0;

  for (const file of jsonFiles) {
    const content = await readFile(join(REELS_DIR, file), 'utf-8');
    const raw = JSON.parse(content);
    if (isExcludedReelRecord(raw)) continue;

    const reel = normalizeReel(raw);

    if (!reel.id) continue;

    const searchableContent = [reel.caption, reel.transcript].join(' ').trim();
    if (!searchableContent) continue;

    const title = reel.caption ? truncateText(reel.caption, 100) : 'Reel de Instagram';

    await index.addCustomRecord({
      url: reel.permalink || `https://www.instagram.com/reel/${reel.id}/`,
      content: searchableContent,
        language: 'es-es',
      meta: {
        title,
        kind: 'reel',
        ...(reel.thumbnailPath ? { image: reel.thumbnailPath } : {}),
      },
      filters: {
        type: ['reel'],
      },
    });

    indexedCount += 1;
  }

  return indexedCount;
}

async function main() {
  console.log('🔍 Building Pagefind index (site + reels)...');

  const { index, errors: createErrors } = await createIndex({ verbose: false });
  if (!index) {
    console.error('❌ Failed to create Pagefind index', createErrors);
    process.exit(1);
  }

  const { errors: dirErrors } = await index.addDirectory({
    path: DIST,
    glob: '**/*.{html}',
  });
  if (dirErrors.length > 0) {
    console.error('❌ Errors indexing dist HTML:', dirErrors);
    process.exit(1);
  }

  const reelCount = await indexReels(index);

  const { errors: writeErrors } = await index.writeFiles({
    outputPath: PAGEFIND_DIR,
  });
  if (writeErrors.length > 0) {
    console.error('❌ Errors writing Pagefind index:', writeErrors);
    process.exit(1);
  }

  console.log(`✅ Pagefind: site HTML + ${reelCount} reels → ${PAGEFIND_DIR}`);
}

main().catch((error) => {
  console.error('❌ Pagefind index failed:', error);
  process.exit(1);
});