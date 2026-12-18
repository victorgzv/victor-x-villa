/**
 * Generation tests: 18 pillars, both modes, Thailand coords, return buffer.
 * Run via: npm run test:planner-generate
 */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defaultAnswers } from './constants.ts';
import {
  buildFullItinerary,
  buildPreviewBlueprint,
  buildRoute,
} from './generate.ts';
import { isLivePillarUrl, PILLAR_URLS } from './pillars.ts';
import { mapPlacesFromItinerary } from './places.ts';

const GUIAS = join(import.meta.dirname, '../../content/guias');
const guideFiles = readdirSync(GUIAS).filter((f) => f.endsWith('.md'));
assert.equal(guideFiles.length, 18, `expected 18 pillar guides, got ${guideFiles.length}`);
assert.equal(PILLAR_URLS.size, 18);

const bkk = {
  ...defaultAnswers('bangkok'),
  duration: '4' as const,
  interests: ['templos' as const, 'street-food' as const, 'rooftops' as const],
  stayArea: 'sukhumvit' as const,
  experience: 'first' as const,
};
const bkkItin = buildFullItinerary(bkk, 'deterministic', 'test-bkk');
assert.ok(bkkItin.tripTitle.includes('Bangkok'));
assert.equal(bkkItin.days.length, 4);
assert.ok(bkkItin.dailyBudgetThb.max > bkkItin.dailyBudgetThb.min);
assert.ok(bkkItin.stayRecommendation.guideUrl);
assert.ok(bkkItin.days[0].morning.howToGetThere || bkkItin.days[0].transport);
for (const day of bkkItin.days) {
  for (const link of day.guideLinks || []) {
    assert.ok(isLivePillarUrl(link.url), `dead guide link ${link.url}`);
  }
  for (const block of [day.morning, day.midday, day.afternoon, day.evening]) {
    if (!block?.lat || !block?.lng) continue;
    assert.ok(block.lat >= 5 && block.lat <= 21, `lat out of Thailand ${block.lat}`);
    assert.ok(block.lng >= 97 && block.lng <= 106, `lng out of Thailand ${block.lng}`);
  }
}
const places = mapPlacesFromItinerary(bkkItin);
assert.ok(places.length >= 8);
for (const p of places) {
  assert.ok(p.lat >= 5 && p.lat <= 21);
  assert.ok(p.lng >= 97 && p.lng <= 106);
  assert.ok(p.mapsUrl.includes('google.com/maps'));
}

const preview = buildPreviewBlueprint(bkk);
assert.ok(preview.tripTitle);
assert.equal(preview.lockedDays[0].stopCount >= 3, true);
assert.ok(preview.dailyBudgetThb.min > 0);

const th = {
  ...defaultAnswers('thailand'),
  duration: '8-10' as const,
  interests: ['norte' as const, 'playas' as const],
  returnFrom: 'bangkok' as const,
  experience: 'first' as const,
};
const route = buildRoute(th);
assert.ok(route.some((r) => r.isReturnBuffer), 'must include return buffer');
const last = route[route.length - 1];
assert.ok(last.isReturnBuffer);
assert.ok(/bangkok/i.test(last.city));
assert.ok(last.nights >= 1);

const thItin = buildFullItinerary(th, 'deterministic', 'test-th');
assert.ok(thItin.days.length >= 8);
for (const day of thItin.days) {
  for (const link of day.guideLinks || []) {
    assert.ok(isLivePillarUrl(link.url), `thailand dead link ${link.url}`);
  }
}
for (const s of thItin.relatedSources || []) {
  if (s.type === 'guide') assert.ok(isLivePillarUrl(s.url), `related dead ${s.url}`);
}

console.log(
  `✅ generate ok — Bangkok ${bkkItin.days.length}d, Thailand ${thItin.days.length}d, 18 pillars, buffer OK`,
);
