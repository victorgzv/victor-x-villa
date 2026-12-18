import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isExcludedReelRecord } from '../../scripts/reel-exclusions.mjs';
import { guideMatchesTopic } from './topic-filters.ts';
import {
  formatReelPublicationDate,
  guideUrlKey,
  rankPagefindGuideHits,
  parseReelTimestamp,
  reelHasCuratedMetadata,
  reelMatchesQuery,
  reelSearchHaystack,
  significantSearchTerms,
  termMatchesWord,
  textMatchesQuery,
  type GuideIndexEntry,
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


assert.ok(parseReelTimestamp('2026-01-07T17:30:32+0000'));
assert.equal(
  formatReelPublicationDate('2026-02-12T11:50:00+0000', new Date('2026-12-07T12:00:00Z')),
  '12 feb',
);
assert.equal(
  formatReelPublicationDate('2025-12-23T18:18:59+0000', new Date('2026-12-07T12:00:00Z')),
  '24 dic 2025',
);

assert.equal(
  isExcludedReelRecord({
    id: '17911135509599736',
    permalink: 'https://www.instagram.com/reel/Dgncsd-hlJE/',
  }),
  true,
);

const reels = loadReels().filter((r) => !isExcludedReelRecord(r));
assert.ok(!reels.some((r) => r.permalink?.includes('Dgncsd-hlJE')));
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

const granMonteIds = matchingReelIds('gran monte', reels);
const granmonteIds = matchingReelIds('granmonte', reels);
assert.ok(granMonteIds.length >= 1, 'expected GranMonte reel(s) for "gran monte"');
assert.ok(granmonteIds.length >= 1, 'expected GranMonte reel(s) for "granmonte"');
for (const id of granmonteIds) {
  assert.ok(
    granMonteIds.includes(id),
    `"gran monte" should include every "granmonte" hit (${id})`,
  );
}
assert.ok(
  granMonteIds.some((id) => /granmonte|gran.?monte/i.test(id)) ||
    reels.some(
      (r) =>
        granMonteIds.includes(r.permalink) &&
        /gran\s*monte/i.test(`${r.caption || ''} ${r.transcript || ''}`),
    ),
  'GranMonte reels should match both spaced and compacted queries',
);
const vinoIds = matchingReelIds('vino', reels);
assert.ok(vinoIds.length >= 1, 'expected vino reel(s)');
assert.ok(
  vinoIds.some((id) => /granmonte|gran.?monte|Dg92-YMR_m-|vinos?|khao/i.test(id)) ||
    reels.some(
      (r) =>
        vinoIds.includes(r.permalink) &&
        /gran\s*monte|vi[nñ]edo|vino/i.test(
          `${r.title || ''} ${(r.topics || []).join(' ')} ${(r.keywords || []).join(' ')} ${r.summary || ''}`,
        ),
    ),
  'vino should match wine / GranMonte thematic reels',
);

const sisterVisitPermalink = 'https://www.instagram.com/reel/DgKaqitxW7O/';
const sisterVisit = reels.find((r) => r.permalink === sisterVisitPermalink);
assert.ok(sisterVisit, 'expected Yadom / Wat Pho reel fixture');
assert.equal(
  reelMatchesQuery(sisterVisit!, 'vino'),
  false,
  '"vino" must not match the "mi hermana vino a Tailandia" verb use',
);
assert.ok(
  !vinoIds.includes(sisterVisitPermalink),
  'vino results must exclude the sister-visit Yadom reel',
);
assert.ok(
  matchingReelIds('hermana', reels).includes(sisterVisitPermalink) ||
    matchingReelIds('yadom', reels).includes(sisterVisitPermalink),
  'sister-visit reel should match hermana or its real topic (yadom)',
);
assert.ok(matchingReelIds('yadom', reels).includes(sisterVisitPermalink), 'expected yadom hit');
assert.ok(matchingReelIds('bangkok', reels).length >= 1, 'expected bangkok reel(s)');
assert.ok(matchingReelIds('chiang mai', reels).length >= 1, 'expected chiang mai reel(s)');
assert.ok(matchingReelIds('khao yai', reels).length >= 1, 'expected khao yai reel(s)');
assert.ok(matchingReelIds('comida', reels).length >= 1, 'expected comida reel(s)');

// Curated metadata is preferred over raw caption prose when present.
const curatedOnly: ReelEntry = {
  caption: 'Mi hermana vino a verme a Bangkok y fuimos a un taller.',
  transcript: '',
  permalink: 'https://www.instagram.com/reel/curated-only/',
  thumbnailPath: '/reels/curated-only.webp',
  title: 'Taller de yadom en Bangkok',
  topics: ['yadom', 'taller'],
  places: ['Bangkok', 'Wat Pho'],
  keywords: ['yadom', 'inhalador', 'hierbas'],
  summary: 'Taller para crear tu propio yadom junto a Wat Pho.',
};
assert.equal(reelHasCuratedMetadata(curatedOnly), true);
assert.equal(reelMatchesQuery(curatedOnly, 'vino'), false);
assert.equal(reelMatchesQuery(curatedOnly, 'yadom'), true);
assert.equal(reelMatchesQuery(curatedOnly, 'hermana'), false);
assert.equal(/vino/.test(reelSearchHaystack(curatedOnly)), false);

const legacyFallback: ReelEntry = {
  caption: 'Probando vinos en GranMonte Khao Yai',
  transcript: '',
  permalink: 'https://www.instagram.com/reel/legacy/',
  thumbnailPath: '/reels/legacy.webp',
};
assert.equal(reelHasCuratedMetadata(legacyFallback), false);
assert.equal(reelMatchesQuery(legacyFallback, 'vino'), true);

const guides = JSON.parse(
  readFileSync(join(ROOT, 'public/guides-search-index.json'), 'utf-8'),
) as GuideIndexEntry[];
const guidesByUrl = new Map(guides.map((g) => [guideUrlKey(g.url), g]));

const visadoGuide = guides.find((g) => g.slug === 'visado-tailandia-espanoles');
assert.ok(visadoGuide, 'visado fixture');
assert.equal(guideMatchesTopic(visadoGuide!, 'visados'), true);
assert.equal(guideMatchesTopic(visadoGuide!, 'bangkok'), false);

const aeropuertoUrl = '/guias/tailandia/aeropuerto-bangkok-al-centro/';
const aeropuertoGuide = guidesByUrl.get(guideUrlKey(aeropuertoUrl));
assert.ok(aeropuertoGuide, 'aeropuerto fixture guide');

const crowdedReelHits = Array.from({ length: 60 }, (_, i) => ({
  url: `https://www.instagram.com/reel/${i}/`,
  excerpt: 'aeropuerto en el video',
  content: 'aeropuerto',
  meta: { kind: 'reel' as const, title: 'reel' },
  filters: { type: ['reel'] },
}));

const crowdedMixed = [
  ...crowdedReelHits,
  {
    url: aeropuertoUrl,
    excerpt: aeropuertoGuide!.description,
    content: `${aeropuertoGuide!.title} ${aeropuertoGuide!.description} aeropuerto`,
    meta: { title: aeropuertoGuide!.title },
    filters: { type: ['guide'] },
  },
];

const crowdedRanked = rankPagefindGuideHits(crowdedMixed, 'aeropuerto', guidesByUrl);
assert.equal(crowdedRanked.length, 1);
assert.equal(guideUrlKey(crowdedRanked[0]!.url), guideUrlKey(aeropuertoUrl));

console.log('✅ guias-search.test.ts passed');