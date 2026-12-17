/**
 * Key/value store backed by Netlify Blobs with an in-memory fallback for
 * local builds, `astro check`, and headless tests without Blobs credentials.
 */
import { getStore } from '@netlify/blobs';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const memory = new Map<string, string>();

function memKey(store: string, key: string): string {
  return `${store}::${key}`;
}

async function openStore(name: string) {
  return getStore({ name, consistency: 'strong' });
}

export async function kvGetJson<T>(store: string, key: string): Promise<T | null> {
  try {
    const s = await openStore(store);
    const value = await s.get(key, { type: 'json' });
    if (value === null || value === undefined) return null;
    return value as T;
  } catch {
    const raw = memory.get(memKey(store, key));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
}

export async function kvSetJson(store: string, key: string, value: unknown): Promise<void> {
  const serialized = JSON.stringify(value);
  memory.set(memKey(store, key), serialized);
  try {
    const s = await openStore(store);
    await s.setJSON(key, value as Json);
  } catch {
    // Memory fallback already written.
  }
}

export async function kvDelete(store: string, key: string): Promise<void> {
  memory.delete(memKey(store, key));
  try {
    const s = await openStore(store);
    await s.delete(key);
  } catch {
    // ignore
  }
}

export async function kvListKeys(store: string, prefix = ''): Promise<string[]> {
  try {
    const s = await openStore(store);
    const { blobs } = await s.list({ prefix: prefix || undefined });
    return blobs.map((b) => b.key);
  } catch {
    const out: string[] = [];
    const needle = `${store}::${prefix}`;
    for (const k of memory.keys()) {
      if (k.startsWith(needle) || (prefix === '' && k.startsWith(`${store}::`))) {
        out.push(k.slice(`${store}::`.length));
      }
    }
    return out;
  }
}

/** Test helper: clear in-memory fallback (does not touch Netlify Blobs). */
export function kvClearMemory(): void {
  memory.clear();
}
