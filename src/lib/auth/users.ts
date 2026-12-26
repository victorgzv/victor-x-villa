import { kvGetJson, kvListKeys, kvSetJson } from '../store/kv.ts';
import { hashPassword, verifyPassword } from './password.ts';
import {
  STORE_USER_INDEX,
  STORE_USERS,
  type AuthProvider,
  type PublicUser,
  type UserRecord,
} from './types.ts';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toPublic(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    provider: user.provider,
  };
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  return kvGetJson<UserRecord>(STORE_USERS, id);
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  const key = normalizeEmail(email);
  const index = await kvGetJson<{ userId: string }>(STORE_USER_INDEX, `email:${key}`);
  if (!index?.userId) return null;
  return getUserById(index.userId);
}

export async function getUserByGoogleSub(sub: string): Promise<UserRecord | null> {
  const index = await kvGetJson<{ userId: string }>(STORE_USER_INDEX, `google:${sub}`);
  if (!index?.userId) return null;
  return getUserById(index.userId);
}

async function writeUser(user: UserRecord): Promise<void> {
  await kvSetJson(STORE_USERS, user.id, user);
  await kvSetJson(STORE_USER_INDEX, `email:${normalizeEmail(user.email)}`, {
    userId: user.id,
  });
  if (user.googleSub) {
    await kvSetJson(STORE_USER_INDEX, `google:${user.googleSub}`, {
      userId: user.id,
    });
  }
}

export async function createPasswordUser(input: {
  email: string;
  password: string;
  name: string;
}): Promise<{ user: PublicUser } | { error: string }> {
  const email = normalizeEmail(input.email);
  if (!email.includes('@') || input.password.length < 8) {
    return { error: 'Email o contraseña no válidos (mín. 8 caracteres).' };
  }
  const existing = await getUserByEmail(email);
  if (existing) return { error: 'Ya existe una cuenta con ese email.' };

  const now = new Date().toISOString();
  const user: UserRecord = {
    id: crypto.randomUUID(),
    email,
    name: input.name.trim() || email.split('@')[0] || 'Viajero',
    passwordHash: await hashPassword(input.password),
    provider: 'password',
    createdAt: now,
    updatedAt: now,
  };
  await writeUser(user);
  return { user: toPublic(user) };
}

export async function authenticatePassword(
  email: string,
  password: string,
): Promise<{ user: PublicUser } | { error: string }> {
  const user = await getUserByEmail(email);
  if (!user?.passwordHash) {
    return { error: 'Email o contraseña incorrectos.' };
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return { error: 'Email o contraseña incorrectos.' };
  return { user: toPublic(user) };
}

export async function upsertGoogleUser(input: {
  email: string;
  name: string;
  googleSub: string;
  provider?: AuthProvider;
}): Promise<PublicUser> {
  const email = normalizeEmail(input.email);
  const existing =
    (await getUserByGoogleSub(input.googleSub)) || (await getUserByEmail(email));
  const now = new Date().toISOString();
  if (existing) {
    const updated: UserRecord = {
      ...existing,
      email,
      name: input.name || existing.name,
      googleSub: input.googleSub,
      provider: input.provider || existing.provider || 'google',
      updatedAt: now,
    };
    await writeUser(updated);
    return toPublic(updated);
  }
  const user: UserRecord = {
    id: crypto.randomUUID(),
    email,
    name: input.name || email.split('@')[0] || 'Viajero',
    googleSub: input.googleSub,
    provider: input.provider || 'google',
    createdAt: now,
    updatedAt: now,
  };
  await writeUser(user);
  return toPublic(user);
}

export async function updatePassword(
  userId: string,
  newPassword: string,
): Promise<boolean> {
  const user = await getUserById(userId);
  if (!user) return false;
  user.passwordHash = await hashPassword(newPassword);
  user.provider = user.provider === 'google' ? user.provider : 'password';
  user.updatedAt = new Date().toISOString();
  await writeUser(user);
  return true;
}

export function asPublicUser(user: UserRecord): PublicUser {
  return toPublic(user);
}

export async function listAllUserIds(): Promise<string[]> {
  return kvListKeys(STORE_USERS);
}
