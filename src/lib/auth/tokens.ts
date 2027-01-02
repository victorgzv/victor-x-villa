import { kvDelete, kvGetJson, kvSetJson } from '../store/kv.ts';
import {
  ONE_TIME_TTL_MS,
  RESET_TTL_MS,
  STORE_ONE_TIME,
  STORE_RESET,
  type OneTimeTokenRecord,
  type ResetTokenRecord,
} from './types.ts';

function randomToken(): string {
  return crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
}

export async function createResetToken(
  userId: string,
  email: string,
): Promise<ResetTokenRecord> {
  const token = randomToken();
  const now = Date.now();
  const record: ResetTokenRecord = {
    token,
    userId,
    email,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + RESET_TTL_MS).toISOString(),
  };
  await kvSetJson(STORE_RESET, token, record);
  return record;
}

export async function consumeResetToken(
  token: string,
): Promise<{ ok: true; record: ResetTokenRecord } | { ok: false; reason: string }> {
  const record = await kvGetJson<ResetTokenRecord>(STORE_RESET, token);
  if (!record) return { ok: false, reason: 'invalid' };
  if (record.usedAt) return { ok: false, reason: 'used' };
  if (Date.parse(record.expiresAt) < Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  record.usedAt = new Date().toISOString();
  await kvSetJson(STORE_RESET, token, record);
  return { ok: true, record };
}

export async function createOneTimeGuideToken(
  guideId: string,
  userId: string,
  ttlMs = ONE_TIME_TTL_MS,
): Promise<OneTimeTokenRecord> {
  const token = randomToken();
  const now = Date.now();
  const record: OneTimeTokenRecord = {
    token,
    guideId,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttlMs).toISOString(),
  };
  await kvSetJson(STORE_ONE_TIME, token, record);
  return record;
}

export async function consumeOneTimeGuideToken(
  token: string,
  guideId: string,
): Promise<
  | { ok: true; record: OneTimeTokenRecord }
  | { ok: false; reason: 'invalid' | 'mismatch' | 'expired' | 'used' }
> {
  const record = await kvGetJson<OneTimeTokenRecord>(STORE_ONE_TIME, token);
  if (!record) return { ok: false, reason: 'invalid' };
  if (record.guideId !== guideId) return { ok: false, reason: 'mismatch' };
  if (record.usedAt) return { ok: false, reason: 'used' };
  if (Date.parse(record.expiresAt) < Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  record.usedAt = new Date().toISOString();
  await kvSetJson(STORE_ONE_TIME, token, record);
  return { ok: true, record };
}

export async function peekOneTimeToken(
  token: string,
): Promise<OneTimeTokenRecord | null> {
  return kvGetJson<OneTimeTokenRecord>(STORE_ONE_TIME, token);
}

export async function deleteToken(store: string, token: string): Promise<void> {
  await kvDelete(store, token);
}
