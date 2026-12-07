import exclusionConfig from './reel-exclusions.json' with { type: 'json' };

/** Instagram permalink shortcode, e.g. Dgncsd-hlJE */
export function reelShortcodeFromPermalink(permalink) {
  const value = String(permalink ?? '').trim();
  const match = value.match(/\/reel\/([^/?#]+)/i);
  return match ? match[1] : '';
}

/**
 * Manual blocklist + mock reels. API trial detection is handled separately via is_shared_to_feed.
 */
export function isExcludedReelRecord(reel) {
  const id = String(reel?.id ?? '').trim();
  const shortcode = reelShortcodeFromPermalink(reel?.permalink);

  if (id.startsWith('mock-reel')) return true;
  if (exclusionConfig.ids?.includes(id)) return true;
  if (
    shortcode &&
    exclusionConfig.shortcodes?.some((s) => s.toLowerCase() === shortcode.toLowerCase())
  ) {
    return true;
  }
  return false;
}

/**
 * During Instagram sync: skip trial-only reels (is_shared_to_feed === false) when configured.
 */
export function shouldSyncReelFromApi(mediaItem) {
  if (isExcludedReelRecord(mediaItem)) return false;

  if (exclusionConfig.skipWhenNotSharedToFeed && mediaItem?.is_shared_to_feed === false) {
    return false;
  }
  return true;
}