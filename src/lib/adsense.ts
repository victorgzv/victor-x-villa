/**
 * Google AdSense helpers. Never invent a publisher ID — only read PUBLIC_* env.
 */

export function getAdSenseClient(): string | null {
  const raw = (import.meta.env.PUBLIC_ADSENSE_CLIENT || '').trim();
  if (!raw) return null;
  // Accept ca-pub-… or pub-…; normalize to ca-pub-…
  if (/^ca-pub-\d{10,20}$/i.test(raw)) return raw;
  if (/^pub-\d{10,20}$/i.test(raw)) return `ca-${raw}`;
  return null;
}

/** ads.txt publisher id (pub-XXXX) derived from ca-pub-XXXX. */
export function getAdSensePubId(): string | null {
  const client = getAdSenseClient();
  if (!client) return null;
  return client.replace(/^ca-/i, '');
}

export function getAdSenseSlot(envName: string): string | null {
  const raw = (import.meta.env[envName] || '').trim();
  if (!raw) return null;
  // Slot IDs are numeric strings from the AdSense UI.
  if (!/^\d{6,20}$/.test(raw)) return null;
  return raw;
}

export const ADSENSE_SLOT_ENV = {
  listing: 'PUBLIC_ADSENSE_SLOT_LISTING',
  article: 'PUBLIC_ADSENSE_SLOT_ARTICLE',
} as const;
