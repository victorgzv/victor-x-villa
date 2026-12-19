/**
 * Unit tests: guide fulfillment idempotency + magic-token single use.
 * Run: npm run test:planner-fulfill
 */
import assert from 'node:assert/strict';
import { kvClearMemory } from '../store/kv.ts';
import { createPasswordUser, getUserById } from '../auth/users.ts';
import { createGuide, getGuideBySessionId } from '../auth/guides.ts';
import {
  createOneTimeGuideToken,
  consumeOneTimeGuideToken,
} from '../auth/tokens.ts';
import { fulfillPaidGuide } from './fulfill.ts';
import { defaultAnswers } from './constants.ts';
import { buildFullItinerary } from './generate.ts';

kvClearMemory();

const email = `test-${Date.now()}@explora.test`;
const created = await createPasswordUser({
  email,
  password: 'Segura123!',
  name: 'Tester',
});
assert.ok(!('error' in created), 'user create');
const user = await getUserById(created.user.id);
assert.ok(user);

const answers = {
  ...defaultAnswers('bangkok'),
  interests: ['templos' as const, 'street-food' as const],
  stayArea: 'sukhumvit' as const,
};
const sessionId = `preview_idempotency_${Date.now()}`;

const first = await fulfillPaidGuide({
  user,
  sessionId,
  answers,
  previewMode: true,
  sendEmail: false,
});
assert.ok(first.guide.id);
assert.equal(first.reused, false);

const second = await fulfillPaidGuide({
  user,
  sessionId,
  answers,
  previewMode: true,
  sendEmail: false,
});
assert.equal(second.guide.id, first.guide.id, 'same session → same guide');
assert.equal(second.reused, true);

const bySession = await getGuideBySessionId(sessionId);
assert.ok(bySession);
assert.equal(bySession.id, first.guide.id);

// Direct createGuide also idempotent
const itinerary = buildFullItinerary(answers, 'preview', sessionId);
const third = await createGuide({
  userId: user.id,
  sessionId,
  answers,
  itinerary,
  previewMode: true,
});
assert.equal(third.id, first.guide.id);

// Magic token: burn once
const tok = await createOneTimeGuideToken(first.guide.id, user.id);
const ok = await consumeOneTimeGuideToken(tok.token, first.guide.id);
assert.equal(ok.ok, true);
const reused = await consumeOneTimeGuideToken(tok.token, first.guide.id);
assert.equal(reused.ok, false);
assert.equal(reused.reason, 'used');

const foreign = await createOneTimeGuideToken(first.guide.id, user.id);
const wrongGuide = await consumeOneTimeGuideToken(foreign.token, 'not-the-guide');
assert.equal(wrongGuide.ok, false);

console.log('✅ planner fulfill + magic-token idempotency ok');
