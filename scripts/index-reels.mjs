#!/usr/bin/env node
/**
 * Index Instagram reels in Pagefind as custom records.
 * Run after Pagefind has indexed the site.
 */

import { createIndex } from 'pagefind';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';

const REELS_DIR = 'src/content/reels';
const PAGEFIND_DIR = 'dist/_pagefind';

async function indexReels() {
  console.log('🎬 Indexing Instagram reels in Pagefind...');
  
  try {
    // Check if reels directory exists and has files
    const reelFiles = await readdir(REELS_DIR).catch(() => []);
    const jsonFiles = reelFiles.filter(f => f.endsWith('.json'));
    
    if (jsonFiles.length === 0) {
      console.log('ℹ️  No reels to index');
      return;
    }
    
    // Create Pagefind index
    const { index } = await createIndex({});
    
    // Index each reel
    for (const file of jsonFiles) {
      const content = await readFile(join(REELS_DIR, file), 'utf-8');
      const reel = JSON.parse(content);
      
      // Create searchable content
      const searchableContent = [
        reel.caption || '',
        reel.transcript || ''
      ].join(' ').trim();
      
      if (!searchableContent) {
        console.log(`⚠️  Skipping reel ${reel.id}: no searchable content`);
        continue;
      }
      
      // Add custom record
      await index.addCustomRecord({
        url: reel.permalink,
        content: searchableContent,
        language: 'es',
        meta: {
          title: reel.caption ? reel.caption.slice(0, 100) : 'Reel de Instagram',
          image: reel.thumbnailPath,
        },
        filters: {
          type: ['reel']
        },
      });
      
      console.log(`✅ Indexed reel ${reel.id}`);
    }
    
    // Write updated index
    const { errors } = await index.writeFiles({
      outputPath: PAGEFIND_DIR
    });
    
    if (errors.length > 0) {
      console.error('❌ Errors writing Pagefind index:', errors);
      process.exit(1);
    }
    
    console.log(`✅ Indexed ${jsonFiles.length} reels in Pagefind`);
  } catch (error) {
    console.error('❌ Error indexing reels:', error);
    process.exit(1);
  }
}

indexReels();
