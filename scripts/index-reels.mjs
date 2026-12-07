#!/usr/bin/env node
/**
 * @deprecated Use scripts/pagefind-index.mjs (site HTML + reels in one index).
 * This script overwrote the site index if run alone.
 */

import { createIndex } from 'pagefind';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { isExcludedReelRecord } from './reel-exclusions.mjs';

const REELS_DIR = 'src/content/reels';
const PAGEFIND_DIR = 'dist/_pagefind';

function asString(value) {
  if (value == null) return '';
  return String(value).trim();
}

/**
 * Truncate by Unicode code point so we never split a surrogate pair.
 * Pagefind JSON breaks on lone surrogates (e.g. caption.slice(0, 100) mid-emoji).
 */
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
    timestamp: asString(raw.timestamp),
    thumbnailPath: asString(raw.thumbnailPath),
  };
}

async function indexReels() {
  console.log('🎬 Indexing Instagram reels in Pagefind...');

  try {
    const reelFiles = await readdir(REELS_DIR).catch(() => []);
    const jsonFiles = reelFiles.filter((f) => f.endsWith('.json'));

    if (jsonFiles.length === 0) {
      console.log('ℹ️  No reels to index');
      return;
    }

    const { index } = await createIndex({});

    let indexedCount = 0;

    for (const file of jsonFiles) {
      const content = await readFile(join(REELS_DIR, file), 'utf-8');
      const raw = JSON.parse(content);
      if (isExcludedReelRecord(raw)) continue;
      const reel = normalizeReel(raw);

      if (!reel.id) {
        console.log(`⚠️  Skipping ${file}: missing id`);
        continue;
      }

      const searchableContent = [reel.caption, reel.transcript].join(' ').trim();

      if (!searchableContent) {
        console.log(`⚠️  Skipping reel ${reel.id}: no searchable content`);
        continue;
      }

      const title = reel.caption
        ? truncateText(reel.caption, 100)
        : 'Reel de Instagram';

      await index.addCustomRecord({
        url: reel.permalink || `https://www.instagram.com/reel/${reel.id}/`,
        content: searchableContent,
        language: 'es',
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
      console.log(`✅ Indexed reel ${reel.id}`);
    }

    const { errors } = await index.writeFiles({
      outputPath: PAGEFIND_DIR,
    });

    if (errors.length > 0) {
      console.error('❌ Errors writing Pagefind index:', errors);
      process.exit(1);
    }

    console.log(`✅ Indexed ${indexedCount} reels in Pagefind`);
  } catch (error) {
    console.error('❌ Error indexing reels:', error);
    process.exit(1);
  }
}

indexReels();