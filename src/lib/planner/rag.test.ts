/**
 * Unit tests for planner RAG index + retrieval.
 * Run: npm run test:planner-rag
 */
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  getPlannerRagIndex,
  normalizeRagText,
  resetPlannerRagCache,
  retrieveForAnswersSync,
  retrieveForQuery,
  tokenize,
} from './rag.ts';
import { defaultAnswers } from './constants.ts';

const ROOT = join(import.meta.dirname, '../../..');
const INDEX_PATH = join(ROOT, 'src/data/planner-rag-index.generated.json');

assert.ok(existsSync(INDEX_PATH), 'expected build-planner-rag to write generated index');

resetPlannerRagCache();
const index = getPlannerRagIndex();
assert.equal(
  index.counts.guides,
  18,
  `expected 18 pillar guides after PR #19, got ${index.counts.guides}`,
);
assert.ok(index.counts.reels >= 50, `expected many reels, got ${index.counts.reels}`);
for (const chunk of index.chunks.filter((c) => c.type === 'guide')) {
  assert.ok(
    chunk.url.startsWith('/guias/tailandia/'),
    `guide url should be pillar path: ${chunk.url}`,
  );
}
assert.ok(
  index.chunks.some((c) => c.type === 'guide'),
  'index must include guides',
);
assert.ok(
  index.chunks.some((c) => c.type === 'reel'),
  'index must include reels',
);
const curatedReels = index.chunks.filter((c) => c.type === 'reel' && c.curated);
assert.ok(
  curatedReels.length >= 50,
  `expected curated Reel metadata on most reels, got ${curatedReels.length}`,
);
assert.ok(
  curatedReels.some((c) => (c.topics?.length || 0) + (c.places?.length || 0) > 0),
  'curated reels should expose topics/places',
);

const raw = JSON.parse(readFileSync(INDEX_PATH, 'utf-8'));
assert.equal(raw.chunks.length, index.chunks.length);
for (const chunk of index.chunks.slice(0, 5)) {
  assert.ok(chunk.id && chunk.title && chunk.url && chunk.text);
  assert.ok(chunk.type === 'guide' || chunk.type === 'reel');
}

assert.deepEqual(tokenize('Rooftops & Sky-Bar'), ['rooftops', 'sky', 'bar']);
assert.equal(normalizeRagText('Café'), 'cafe');

function assertHits(query: string, needles: RegExp[], label: string) {
  const hits = retrieveForQuery(query, { limit: 18, mode: 'bangkok' });
  assert.ok(hits.length >= 1, `${label}: expected ≥1 hit for "${query}"`);
  const blob = hits
    .map((h) => `${h.title} ${h.excerpt} ${h.tags.join(' ')} ${h.text}`)
    .join('\n')
    .toLowerCase();
  for (const re of needles) {
    assert.ok(re.test(blob), `${label}: no hit matching ${re} in top results for "${query}"`);
  }
  const types = new Set(hits.map((h) => h.type));
  assert.ok(types.size >= 1, `${label}: empty types`);
  console.log(
    `✓ ${label}: ${hits.length} hits (guides=${hits.filter((h) => h.type === 'guide').length}, reels=${hits.filter((h) => h.type === 'reel').length})`,
  );
}

assertHits('vino', [/vino|wine|degustaci[oó]n|men[uú]/i], 'vino');
assertHits('rooftops', [/rooftop|sky ?bar|mahanakhon|skyline/i], 'rooftops');
assertHits('street food', [/street food|comida callejera|mercado|yaowarat|night market/i], 'street food');
assertHits('masajes', [/masaje|massage|spa|wellness/i], 'masajes');
assertHits('Ayutthaya', [/ayutthaya/i], 'Ayutthaya');

const cafeAnswers = {
  ...defaultAnswers('bangkok'),
  interests: ['cafes' as const],
  stayArea: 'sukhumvit' as const,
  note: 'cafeterías de barrio',
};
const cafeHits = retrieveForAnswersSync(cafeAnswers, { limit: 16 });
assert.ok(cafeHits.length >= 3, 'cafes answers should retrieve several chunks');
assert.ok(
  cafeHits.some((h) => /cafe|cafeter|coffee|ari|song wat|talat/i.test(`${h.title} ${h.text}`)),
  'cafes answers should surface cafe/local-barrio content',
);
console.log(`✓ cafes+note: ${cafeHits.length} chunks`);

console.log(
  `\n✅ planner RAG ok — ${index.counts.guides} guides + ${index.counts.reels} reels indexed`,
);
