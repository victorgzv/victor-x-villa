import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  reelMatchesQuery,
  significantSearchTerms,
  termMatchesWord,
  textMatchesQuery,
  type ReelEntry,
} from './guias-search.ts';

const ROOT = join(import.meta.dirname, '../..');

function loadReels(): ReelEntry[] {
  const dir = join(ROOT, 'src/content/reels');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf-8')) as ReelEntry);
}

function matchingReelIds(query: string, reels: ReelEntry[]): string[] {
  return reels.filter((r) => reelMatchesQuery(r, query)).map((r) => r.permalink);
}


const reels = loadReels();
const cnyQueries = [
  'Año Nuevo Chino Bangkok',
  'ano nuevo chino bangkok',
  'chino bangkok año nuevo',
  'Año Nuevo Chino en Bangkok',
];

const cnySets = cnyQueries.map((q) => new Set(matchingReelIds(q, reels)));
for (const q of cnyQueries) {
  const ids = matchingReelIds(q, reels);
  assert.ok(ids.length >= 1, `expected CNY reel(s) for "${q}", got 0`);
}
for (let i = 1; i < cnySets.length; i++) {
  assert.deepEqual(
    [...cnySets[i]].sort(),
    [...cnySets[0]].sort(),
    `CNY queries should return the same reel set`,
  );
}

assert.deepEqual(significantSearchTerms('Año Nuevo Chino en Bangkok'), [
  'ano',
  'nuevo',
  'chino',
  'bangkok',
]);

assert.equal(matchingReelIds('vacunas', reels).length, 0);
assert.equal(textMatchesQuery('vacunacion infantil', 'vacunas'), false);
assert.equal(termMatchesWord('vacunas', 'va'), false);

console.log('✅ guias-search.test.ts passed');