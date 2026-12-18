import Fuse from 'fuse.js';
import {
  type TopicId,
  guideMatchesTopic,
  reelMatchesTopic,
  textMatchesTopic,
  topicLabel,
} from './topic-filters.ts';

export interface GuideIndexEntry {
  title: string;
  description: string;
  url: string;
  categoria: string;
  slug: string;
}

export interface ReelEntry {
  caption: string;
  transcript: string;
  permalink: string;
  thumbnailPath: string;
  timestamp?: string;
  /** Optional curated thematic metadata (preferred search corpus). */
  title?: string;
  topics?: string[];
  places?: string[];
  keywords?: string[];
  summary?: string;
}

const REEL_DATE_TIME_ZONE = 'Asia/Bangkok';

/** Parse Instagram API timestamps (may use `+0000` without a colon). */
export function parseReelTimestamp(isoTimestamp: string): Date | null {
  const raw = isoTimestamp.trim();
  if (!raw) return null;
  const normalized = raw.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return null;
  return new Date(ms);
}

/**
 * Spanish publication label for a reel cover card.
 * Current calendar year in Asia/Bangkok: "12 feb"; older: "12 feb 2025".
 */
export function formatReelPublicationDate(
  isoTimestamp: string,
  referenceDate: Date = new Date(),
): string {
  const published = parseReelTimestamp(isoTimestamp);
  if (!published) return '';

  const yearFormatter = new Intl.DateTimeFormat('es', {
    timeZone: REEL_DATE_TIME_ZONE,
    year: 'numeric',
  });
  const publishedYear = Number(yearFormatter.format(published));
  const currentYear = Number(yearFormatter.format(referenceDate));

  const partsFormatter = new Intl.DateTimeFormat('es', {
    timeZone: REEL_DATE_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    ...(publishedYear !== currentYear ? { year: 'numeric' } : {}),
  });

  const segments = partsFormatter.formatToParts(published);
  const day = segments.find((p) => p.type === 'day')?.value ?? '';
  let month = segments.find((p) => p.type === 'month')?.value ?? '';
  month = month.replace(/\./g, '').toLowerCase();
  const year = segments.find((p) => p.type === 'year')?.value;

  if (!day || !month) return '';
  return year ? `${day} ${month} ${year}` : `${day} ${month}`;
}

type PagefindFilters = Record<string, unknown>;

type PagefindResultData = {
  url: string;
  meta: { title?: string; kind?: string };
  excerpt: string;
  content?: string;
  filters?: Record<string, string[]>;
};

type PagefindModule = {
  search: (
    query: string,
    options?: { filters?: PagefindFilters },
  ) => Promise<{
    results: Array<{ data: () => Promise<PagefindResultData> }>;
  }>;
};

/** Pagefind queries for guides — separate from reels (reels use client-side token match). */
export const PAGEFIND_GUIDE_TYPE_FILTERS: PagefindFilters = {
  type: ['guide'],
};

export const PAGEFIND_EXCLUDE_REEL_FILTERS: PagefindFilters = {
  not: { type: ['reel'] },
};

const PAGEFIND_GUIDE_FILTER_STRATEGIES: PagefindFilters[] = [
  PAGEFIND_GUIDE_TYPE_FILTERS,
  PAGEFIND_EXCLUDE_REEL_FILTERS,
];

const PAGEFIND_GUIDE_SCAN_LIMIT = 250;

export interface GuiasSearchOptions {
  guidesIndex: GuideIndexEntry[];
  reelsData?: ReelEntry[];
  showReels: boolean;
  hideSelectors: string[];
  enableTopicFilters?: boolean;
}

interface MergedResult {
  url: string;
  title: string;
  excerpt: string;
  categoria: string;
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ');
}

const SLUG_BOOSTS: Record<string, string[]> = {
  ayutaya: ['excursion-ayutthaya-desde-bangkok'],
  ayuthaya: ['excursion-ayutthaya-desde-bangkok'],
  chiangmai: ['guia-chiang-mai'],
  kolanta: ['guia-koh-lanta', 'phuket-a-koh-lanta-como-ir'],
  kohlanta: ['guia-koh-lanta'],
};

const FUSE_MAX_SCORE = 0.3;

const SPANISH_STOPWORDS = new Set([
  'a',
  'al',
  'con',
  'de',
  'del',
  'el',
  'en',
  'la',
  'las',
  'lo',
  'los',
  'o',
  'para',
  'por',
  'que',
  'un',
  'una',
  'y',
  'u',
]);

function truncateByCodePoints(text: string, maxLength: number): string {
  if (!text || maxLength <= 0) return '';
  const chars = [...text];
  if (chars.length <= maxLength) return text;
  return `${chars.slice(0, maxLength).join('')}…`;
}

function boostedSlugsForQuery(query: string): string[] {
  const compact = normalize(query).replace(/\s+/g, '');
  return SLUG_BOOSTS[compact] ?? [];
}

export function expandQueryTypo(query: string): string {
  let q = query.trim();
  const rules: Array<[RegExp, string]> = [
    [/ayutaya/gi, 'ayutthaya'],
    [/ayuthaya/gi, 'ayutthaya'],
    [/chiangmai/gi, 'chiang mai'],
    [/kolanta/gi, 'koh lanta'],
    [/kohlanta/gi, 'koh lanta'],
  ];
  for (const [pattern, replacement] of rules) {
    q = q.replace(pattern, replacement);
  }
  return q;
}

export function tokenizeQuery(query: string): string[] {
  return normalize(expandQueryTypo(query))
    .split(/[\s-]+/)
    .filter(Boolean);
}

/** Significant tokens: normalized, stopwords removed, length >= 3 (order-independent AND match). */
export function significantSearchTerms(query: string): string[] {
  return tokenizeQuery(query).filter((term) => term.length >= 3 && !SPANISH_STOPWORDS.has(term));
}

export function queryTerms(query: string): string[] {
  return significantSearchTerms(query);
}

/** Pagefind query: stopwords stripped, accents normalized — typo expansion is not applied (index text may use alternate spellings). */
export function pagefindSearchQuery(query: string): string {
  const terms = normalize(query)
    .split(/[\s-]+/)
    .filter((term) => term.length >= 3 && !SPANISH_STOPWORDS.has(term));
  if (terms.length === 0) {
    return normalize(query).trim();
  }
  return terms.join(' ');
}

function wordsIn(text: string): string[] {
  return normalize(text).split(/[\s-]+/).filter(Boolean);
}

/** Minimum prefix length for stem / partial-word matching on a query term. */
export function minPrefixLengthForTerm(term: string): number {
  if (term.length < 3) return term.length;
  return Math.max(4, Math.ceil(term.length * 0.7));
}

/** Whether a query term matches a single normalized word (whole word or valid prefix/stem). */
export function termMatchesWord(term: string, word: string): boolean {
  if (!term || !word) return false;
  if (term === word) return true;

  const minPrefix = minPrefixLengthForTerm(term);

  if (term.length >= minPrefix && word.startsWith(term)) return true;
  if (word.length >= minPrefix && term.startsWith(word)) return true;

  if (Math.abs(term.length - word.length) > 2) return false;

  let shared = 0;
  const limit = Math.min(term.length, word.length);
  while (shared < limit && term[shared] === word[shared]) shared += 1;
  return shared >= minPrefix;
}

export function termMatchesInText(term: string, text: string): boolean {
  const words = wordsIn(text);
  if (words.some((word) => termMatchesWord(term, word))) return true;

  const compact = normalize(text).replace(/\s+/g, '');
  const minPrefix = minPrefixLengthForTerm(term);
  if (term.length < minPrefix) return false;

  if (compact === term || compact.startsWith(term)) return true;

  const slugChunks = compact.split(/(?=[a-z])/);
  return slugChunks.some((chunk) => termMatchesWord(term, chunk));
}

export function textMatchesQuery(text: string, query: string): boolean {
  const terms = significantSearchTerms(query);
  if (terms.length === 0) return false;

  // Multi-token queries: accept compacted brand forms ("gran monte" ↔ "granmonte").
  if (terms.length > 1) {
    const compactQuery = terms.join('');
    const compactText = normalize(text).replace(/\s+/g, '');
    if (compactQuery.length >= 6 && compactText.includes(compactQuery)) {
      return true;
    }
  }

  return terms.every((term) => termMatchesInText(term, text));
}

function guideSearchText(guide: GuideIndexEntry): string {
  const slugAsWords = guide.slug.replace(/-/g, ' ');
  return `${guide.title} ${guide.description} ${slugAsWords} ${guide.categoria}`;
}

export function guideMatchesQueryMetadata(guide: GuideIndexEntry, query: string): boolean {
  return textMatchesQuery(guideSearchText(guide), query);
}

/** True when a reel has at least one curated thematic field to search. */
export function reelHasCuratedMetadata(reel: ReelEntry): boolean {
  const hasList = (values?: string[]) =>
    Array.isArray(values) && values.some((value) => Boolean(value?.trim()));
  return Boolean(
    reel.title?.trim() ||
      reel.summary?.trim() ||
      hasList(reel.topics) ||
      hasList(reel.places) ||
      hasList(reel.keywords),
  );
}

/** Clean hashtags from a caption (letters/numbers only, length ≥ 3). */
export function extractCleanHashtags(caption: string): string[] {
  if (!caption) return [];
  const tags = caption.match(/#([\p{L}\p{N}_]+)/gu) ?? [];
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const raw of tags) {
    const tag = raw.replace(/^#/, '').replace(/_/g, ' ').trim();
    const key = normalize(tag);
    if (key.length < 3 || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(tag);
  }
  return cleaned;
}

/**
 * Search corpus for a reel.
 * Prefer curated thematic fields (and clean hashtags) so incidental caption
 * verbs/homographs like "vino" (=venir) do not match. Fall back to raw
 * caption+transcript only when curated metadata is missing.
 */
export function reelSearchHaystack(reel: ReelEntry): string {
  if (reelHasCuratedMetadata(reel)) {
    const parts = [
      reel.title || '',
      reel.summary || '',
      ...(reel.topics || []),
      ...(reel.places || []),
      ...(reel.keywords || []),
      ...extractCleanHashtags(reel.caption || ''),
    ];
    return parts.filter(Boolean).join(' ');
  }
  return `${reel.caption || ''} ${reel.transcript || ''}`;
}

export function reelMatchesQuery(reel: ReelEntry, query: string): boolean {
  return textMatchesQuery(reelSearchHaystack(reel), query);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function highlightPlain(text: string, query: string): string {
  const safe = escapeHtml(text);
  const terms = [...new Set(queryTerms(query))];
  return safe.replace(/[\p{L}\p{N}-]+/gu, (word) => {
    const normWord = normalize(word);
    if (terms.some((term) => termMatchesWord(term, normWord))) {
      return `<mark class="guias-search-mark">${word}</mark>`;
    }
    return word;
  });
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Instagram reel permalinks and other off-site hits must never appear as guides. */
export function isReelOrOffsiteUrl(url: string): boolean {
  const value = url.trim();
  if (!value) return true;
  if (/^https?:\/\//i.test(value)) {
    try {
      const { hostname, pathname } = new URL(value);
      if (/instagram\.com$/i.test(hostname) || /instagram\.com$/i.test(hostname.replace(/^www\./i, ''))) {
        return true;
      }
      if (/\/reels?\//i.test(pathname)) return true;
      return false;
    } catch {
      return /instagram\.com/i.test(value);
    }
  }
  return /instagram\.com/i.test(value) || /^\/reels?\//i.test(value);
}

export function guideUrlKey(url: string): string {
  return url.trim().replace(/\/$/, '');
}

/** Only on-site guía URLs present in the embedded guides index are valid. */
export function isGuideSearchResultUrl(url: string, guidesByUrl: Map<string, GuideIndexEntry>): boolean {
  if (isReelOrOffsiteUrl(url)) return false;
  const key = guideUrlKey(url);
  if (!key.startsWith('/guias/')) return false;
  return guidesByUrl.has(key);
}

function isReelPagefindRecord(data: PagefindResultData): boolean {
  if (data.meta?.kind === 'reel') return true;
  const types = data.filters?.type ?? [];
  if (types.some((t) => t.toLowerCase() === 'reel')) return true;
  return isReelOrOffsiteUrl(data.url);
}

function mapPagefindHitToGuide(
  data: PagefindResultData,
  guidesByUrl: Map<string, GuideIndexEntry>,
): MergedResult | null {
  if (isReelPagefindRecord(data)) return null;
  const key = guideUrlKey(data.url);
  const guide = guidesByUrl.get(key);
  if (!guide) return null;
  return {
    url: guide.url,
    title: guide.title,
    excerpt: data.excerpt,
    categoria: guide.categoria,
  };
}

export function sanitizeGuideResults(
  results: MergedResult[],
  guidesByUrl: Map<string, GuideIndexEntry>,
): MergedResult[] {
  const seen = new Set<string>();
  const sanitized: MergedResult[] = [];

  for (const result of results) {
    if (isReelOrOffsiteUrl(result.url)) continue;
    const key = guideUrlKey(result.url);
    const guide = guidesByUrl.get(key);
    if (!guide || seen.has(guide.url)) continue;
    seen.add(guide.url);
    sanitized.push({
      url: guide.url,
      title: guide.title,
      excerpt: result.excerpt,
      categoria: guide.categoria,
    });
  }

  return sanitized;
}

export function mergedResultMatchesQuery(
  result: MergedResult,
  guide: GuideIndexEntry | undefined,
  query: string,
  pagefindContent?: string,
): boolean {
  if (!guide) return false;
  const corpus = [
    guideSearchText(guide),
    result.title,
    stripTags(result.excerpt),
    pagefindContent ? stripTags(pagefindContent) : '',
  ]
    .filter(Boolean)
    .join(' ');
  return textMatchesQuery(corpus, query);
}

/** Rank Pagefind hits into allowlisted guías (skips reels even in a mixed result list). */
export function rankPagefindGuideHits(
  hits: PagefindResultData[],
  query: string,
  guidesByUrl: Map<string, GuideIndexEntry>,
  limit = 12,
): MergedResult[] {
  const out: MergedResult[] = [];
  const seen = new Set<string>();

  for (const data of hits) {
    if (isReelPagefindRecord(data)) continue;
    const guide = mapPagefindHitToGuide(data, guidesByUrl);
    if (!guide) continue;
    const indexed = guidesByUrl.get(guideUrlKey(guide.url));
    if (!indexed || !mergedResultMatchesQuery(guide, indexed, query, data.content)) continue;
    if (seen.has(guide.url)) continue;
    seen.add(guide.url);
    out.push(guide);
    if (out.length >= limit) break;
  }

  return out;
}

export function mountGuiasSearch(root: HTMLElement, options: GuiasSearchOptions): void {
  const input = root.querySelector<HTMLInputElement>('.guias-search-input');
  const clearBtn = root.querySelector<HTMLButtonElement>('.guias-search-clear');
  const panel = root.querySelector<HTMLElement>('.guias-search-panel');
  const topicFilters = root.querySelector<HTMLElement>('[data-topic-filters]');
  const topicFilterPanel = topicFilters;
  const reelsSection = root.querySelector<HTMLElement>('[data-reels-section]');
  const reelsToggle = root.querySelector<HTMLButtonElement>('[data-reels-toggle]');
  const reelsToggleLabel = root.querySelector<HTMLElement>('[data-reels-toggle-label]');
  const reelsBody = root.querySelector<HTMLElement>('[data-reels-body]');
  const reelsResultsCount = root.querySelector<HTMLElement>('[data-reels-count]');
  const reelsCarousel = root.querySelector<HTMLElement>('.reels-carousel');
  const reelsGrid = root.querySelector<HTMLElement>('[data-reels-grid]');
  const reelsPrevBtn = root.querySelector<HTMLButtonElement>('[data-reels-prev]');
  const reelsNextBtn = root.querySelector<HTMLButtonElement>('[data-reels-next]');
  const guidesSection = root.querySelector<HTMLElement>('[data-guides-section]');
  const resultsCount = root.querySelector<HTMLElement>('[data-results-count]');
  const resultsList = root.querySelector<HTMLElement>('[data-results-list]');
  const emptyState = root.querySelector<HTMLElement>('[data-empty-state]');

  if (!input || !clearBtn || !panel || !guidesSection || !resultsCount || !resultsList || !emptyState) {
    return;
  }

  const searchInput = input;
  const searchClearBtn = clearBtn;
  const searchPanel = panel;
  const searchResultsCount = resultsCount;
  const searchResultsList = resultsList;
  const searchEmptyState = emptyState;

  const hideElements = options.hideSelectors
    .map((sel) => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) return null;
      const display = getComputedStyle(el).display;
      return { el, display: display === 'none' ? 'block' : display };
    })
    .filter((item): item is { el: HTMLElement; display: string } => Boolean(item));

  let pagefindModule: PagefindModule | null = null;
  let pagefindLoading: Promise<void> | null = null;
  let fuse: Fuse<GuideIndexEntry & { compactTitle: string; searchTags: string }> | null = null;
  let searchTimeout: ReturnType<typeof setTimeout> | undefined;
  let activeTopic: TopicId | null = null;
  let reelsExpanded = false;
  /** Prefetch nearby reel thumbs in the horizontal scroller (native lazy is viewport-Y biased). */
  let reelsThumbObserver: IntersectionObserver | null = null;
  const REELS_EAGER_THUMB_COUNT = 8;

  const indexByUrl = new Map(options.guidesIndex.map((g) => [g.url.replace(/\/$/, ''), g]));

  function applyTopicToGuideGrid(topic: TopicId | null): void {
    if (!options.enableTopicFilters) return;
    document.querySelectorAll<HTMLElement>('.guide-card').forEach((card) => {
      const haystack = card.dataset.filterText ?? '';
      const show = !topic || textMatchesTopic(haystack, topic);
      card.style.display = show ? 'flex' : 'none';
    });
  }

  function updateTopicPillState(): void {
    if (!topicFilters) return;
    const resetBtn = topicFilters.querySelector<HTMLButtonElement>('[data-topic-reset]');
    if (resetBtn) {
      const all = !activeTopic;
      resetBtn.classList.toggle('active', all);
      resetBtn.setAttribute('aria-pressed', all ? 'true' : 'false');
    }
    topicFilters.querySelectorAll<HTMLButtonElement>('[data-topic]').forEach((btn) => {
      const topic = btn.dataset.topic as TopicId | undefined;
      if (!topic) return;
      const pressed = activeTopic === topic;
      btn.classList.toggle('active', pressed);
      btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    });
  }

  function wireTopicFilters(): void {
    if (!options.enableTopicFilters || !topicFilterPanel) return;
    if (topicFilterPanel.dataset.wired === 'true') return;
    topicFilterPanel.dataset.wired = 'true';

    const resetBtn = topicFilterPanel.querySelector<HTMLButtonElement>('[data-topic-reset]');
    resetBtn?.addEventListener('click', () => {
      activeTopic = null;
      updateTopicPillState();
      applyTopicToGuideGrid(null);
      void performSearch(searchInput.value);
    });

    topicFilterPanel.querySelectorAll<HTMLButtonElement>('[data-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const topic = btn.dataset.topic as TopicId | undefined;
        if (!topic) return;
        activeTopic = activeTopic === topic ? null : topic;
        updateTopicPillState();
        applyTopicToGuideGrid(activeTopic);
        void performSearch(searchInput.value);
      });
    });
    updateTopicPillState();
  }

  function filterGuideResultsByTopic(results: MergedResult[]): MergedResult[] {
    const topic = activeTopic;
    if (!topic) return results;
    return results.filter((item) => {
      const guide = indexByUrl.get(guideUrlKey(item.url));
      return guide ? guideMatchesTopic(guide, topic) : false;
    });
  }

  function ensureFuse(): Fuse<GuideIndexEntry & { compactTitle: string; searchTags: string }> {
    if (!fuse) {
      const fuseIndex = options.guidesIndex.map((g) => ({
        ...g,
        compactTitle: normalize(g.title).replace(/\s+/g, ''),
        searchTags: normalize(`${g.slug.replace(/-/g, ' ')} ${g.categoria}`),
      }));
      fuse = new Fuse(fuseIndex, {
        keys: [
          { name: 'title', weight: 0.55 },
          { name: 'slug', weight: 0.25 },
          { name: 'searchTags', weight: 0.15 },
          { name: 'compactTitle', weight: 0.05 },
        ],
        threshold: 0.28,
        ignoreLocation: true,
        minMatchCharLength: 3,
        ignoreDiacritics: true,
      });
    }
    return fuse;
  }

  async function ensurePagefind(): Promise<void> {
    if (pagefindModule) return;
    if (!pagefindLoading) {
      pagefindLoading = import(
        /* @vite-ignore */ '/_pagefind/pagefind.js' as string,
      ).then((mod) => {
        pagefindModule = mod as PagefindModule;
      });
    }
    await pagefindLoading;
  }

  function setSearching(active: boolean): void {
    hideElements.forEach(({ el, display }) => {
      el.style.display = active ? 'none' : display;
    });
    searchPanel.hidden = !active;
  }

  function updateClearButton(): void {
    searchClearBtn.hidden = searchInput.value.trim().length === 0;
  }

  function searchReels(query: string): ReelEntry[] {
    if (!options.showReels || !options.reelsData?.length) return [];

    if (query.length < 2 && !activeTopic) return [];
    if (query.length >= 2 && significantSearchTerms(query).length === 0 && !activeTopic) {
      return [];
    }

    let results = options.reelsData;

    if (query.length >= 2 && significantSearchTerms(query).length > 0) {
      results = results.filter((reel) => reelMatchesQuery(reel, query));
    }

    const topic = activeTopic;
    if (topic) {
      results = results.filter((reel) => reelMatchesTopic(reel, topic));
    }

    return results;
  }

  const REELS_SCROLL_OVERFLOW_EPSILON = 1;

  function reelsTrackOverflows(): boolean {
    if (!reelsGrid) return false;
    return reelsGrid.scrollWidth > reelsGrid.clientWidth + REELS_SCROLL_OVERFLOW_EPSILON;
  }

  function updateReelsScrollButtons(): void {
    if (!reelsGrid || !reelsPrevBtn || !reelsNextBtn) return;

    const canScroll = reelsTrackOverflows();
    reelsPrevBtn.hidden = true;
    reelsNextBtn.hidden = true;
    reelsPrevBtn.disabled = true;
    reelsNextBtn.disabled = true;

    reelsCarousel?.classList.toggle('reels-carousel--scrollable', canScroll);

    if (!canScroll) return;

    const atStart = reelsGrid.scrollLeft <= REELS_SCROLL_OVERFLOW_EPSILON;
    const atEnd =
      reelsGrid.scrollLeft + reelsGrid.clientWidth >=
      reelsGrid.scrollWidth - REELS_SCROLL_OVERFLOW_EPSILON;

    if (!atStart) {
      reelsPrevBtn.hidden = false;
      reelsPrevBtn.disabled = false;
    }
    if (!atEnd) {
      reelsNextBtn.hidden = false;
      reelsNextBtn.disabled = false;
    }
  }

  function scheduleReelsScrollButtonUpdate(): void {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => updateReelsScrollButtons());
    });
  }

  function wireReelsCarousel(): void {
    if (!reelsGrid || !reelsPrevBtn || !reelsNextBtn) return;
    if (reelsGrid.dataset.carouselWired === 'true') return;
    reelsGrid.dataset.carouselWired = 'true';

    reelsPrevBtn.addEventListener('click', () => {
      if (reelsPrevBtn.disabled) return;
      reelsGrid.scrollBy({ left: -reelsGrid.clientWidth, behavior: 'smooth' });
    });
    reelsNextBtn.addEventListener('click', () => {
      if (reelsNextBtn.disabled) return;
      reelsGrid.scrollBy({ left: reelsGrid.clientWidth, behavior: 'smooth' });
    });
    reelsGrid.addEventListener('scroll', () => updateReelsScrollButtons(), { passive: true });
    window.addEventListener('resize', () => scheduleReelsScrollButtonUpdate());

    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(() => scheduleReelsScrollButtonUpdate());
      resizeObserver.observe(reelsGrid);
    }
  }

  function formatResultsCount(count: number, query: string): string {
    if (count === 0 || !query) return '';
    const label = count === 1 ? 'resultado' : 'resultados';
    return `${count} ${label} para “${query}”`;
  }

  function updateReelsCollapseUi(): void {
    if (!reelsToggle) return;
    reelsToggle.setAttribute('aria-expanded', reelsExpanded ? 'true' : 'false');
    if (reelsBody) reelsBody.hidden = !reelsExpanded;
    if (reelsToggleLabel) {
      reelsToggleLabel.textContent = reelsExpanded
        ? 'Ocultar reels relacionados'
        : 'Ver reels relacionados';
    }
    if (reelsExpanded) scheduleReelsScrollButtonUpdate();
  }

  function wireReelsCollapse(): void {
    if (!reelsToggle || reelsToggle.dataset.wired === 'true') return;
    reelsToggle.dataset.wired = 'true';
    reelsToggle.addEventListener('click', () => {
      reelsExpanded = !reelsExpanded;
      updateReelsCollapseUi();
    });
    updateReelsCollapseUi();
  }

  function disconnectReelThumbObserver(): void {
    reelsThumbObserver?.disconnect();
    reelsThumbObserver = null;
  }

  function markReelThumbState(
    thumb: HTMLElement,
    img: HTMLImageElement,
    state: 'loading' | 'loaded' | 'error',
  ): void {
    thumb.classList.toggle('is-loading', state === 'loading');
    thumb.classList.toggle('is-loaded', state === 'loaded');
    thumb.classList.toggle('is-error', state === 'error');
    img.classList.toggle('is-loaded', state === 'loaded');
  }

  function loadReelThumbnail(img: HTMLImageElement): void {
    if (img.dataset.reelThumbState === 'loaded' || img.dataset.reelThumbState === 'loading') {
      return;
    }
    const thumb = img.closest<HTMLElement>('.reel-thumbnail');
    if (!thumb) return;

    const src = img.dataset.src?.trim();
    if (!src) {
      img.dataset.reelThumbState = 'error';
      markReelThumbState(thumb, img, 'error');
      return;
    }

    img.dataset.reelThumbState = 'loading';
    markReelThumbState(thumb, img, 'loading');

    const finishLoaded = () => {
      img.dataset.reelThumbState = 'loaded';
      markReelThumbState(thumb, img, 'loaded');
    };
    const finishError = () => {
      img.dataset.reelThumbState = 'error';
      markReelThumbState(thumb, img, 'error');
    };

    img.addEventListener('load', finishLoaded, { once: true });
    img.addEventListener('error', finishError, { once: true });
    img.src = src;
    // Cached / already-decoded images often skip a second "load" event.
    if (img.complete) {
      if (img.naturalWidth > 0) finishLoaded();
      else finishError();
    }
  }

  function wireReelThumbnails(): void {
    if (!reelsGrid) return;
    disconnectReelThumbObserver();

    const thumbs = [...reelsGrid.querySelectorAll<HTMLElement>('.reel-thumbnail')];
    thumbs.forEach((thumb, index) => {
      const img = thumb.querySelector<HTMLImageElement>('img[data-reel-thumb]');
      if (!img) return;
      if (index < REELS_EAGER_THUMB_COUNT) {
        loadReelThumbnail(img);
      }
    });

    if (typeof IntersectionObserver === 'undefined') {
      thumbs.forEach((thumb) => {
        const img = thumb.querySelector<HTMLImageElement>('img[data-reel-thumb]');
        if (img) loadReelThumbnail(img);
      });
      return;
    }

    // Prefetch ~1–2 card widths ahead/behind inside the horizontal track.
    reelsThumbObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const img = entry.target.querySelector<HTMLImageElement>('img[data-reel-thumb]');
          if (img) {
            loadReelThumbnail(img);
            reelsThumbObserver?.unobserve(entry.target);
          }
        }
      },
      {
        root: reelsGrid,
        rootMargin: '0px 140% 0px 140%',
        threshold: 0.01,
      },
    );

    thumbs.slice(REELS_EAGER_THUMB_COUNT).forEach((thumb) => {
      reelsThumbObserver?.observe(thumb);
    });
  }

  function renderReels(reels: ReelEntry[], queryLabel: string, expandByDefault = false): void {
    if (!reelsSection || !reelsGrid) return;
    if (!options.showReels || reels.length === 0) {
      disconnectReelThumbObserver();
      reelsSection.hidden = true;
      reelsGrid.innerHTML = '';
      if (reelsResultsCount) reelsResultsCount.textContent = '';
      reelsExpanded = false;
      updateReelsCollapseUi();
      scheduleReelsScrollButtonUpdate();
      return;
    }
    reelsSection.hidden = false;
    if (expandByDefault) {
      reelsExpanded = true;
    }
    if (reelsResultsCount) {
      reelsResultsCount.textContent = formatResultsCount(reels.length, queryLabel);
    }
    updateReelsCollapseUi();
    reelsGrid.innerHTML = reels
      .map((reel, index) => {
        const caption = reel.caption || 'Reel de Instagram de Explora Bangkok';
        const altCaption = `Miniatura del reel: ${truncateByCodePoints(caption, 80)}`;
        const dateLabel = reel.timestamp ? formatReelPublicationDate(reel.timestamp) : '';
        const dateIso = reel.timestamp ? parseReelTimestamp(reel.timestamp)?.toISOString() : '';
        const dateMarkup =
          dateLabel && dateIso
            ? `<time class="reel-date" datetime="${escapeHtml(dateIso)}">${escapeHtml(dateLabel)}</time>`
            : '';
        const eager = index < REELS_EAGER_THUMB_COUNT;
        const fetchPriority = index < 2 ? 'high' : 'auto';
        return `
          <a
            href="${escapeHtml(reel.permalink)}"
            target="_blank"
            rel="noopener noreferrer"
            class="reel-card"
            role="listitem"
          >
            <div class="reel-thumbnail is-loading">
              <div class="reel-thumb-skeleton" aria-hidden="true"></div>
              <div class="reel-thumb-spinner" aria-hidden="true"></div>
              <img
                data-reel-thumb
                data-src="${escapeHtml(reel.thumbnailPath)}"
                alt="${escapeHtml(altCaption)}"
                width="156"
                height="278"
                decoding="async"
                ${eager ? `fetchpriority="${fetchPriority}"` : ''}
                class="reel-thumb-img"
              />
              <div class="reel-play-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>
              </div>
              ${dateMarkup}
            </div>
            <p class="reel-caption">${escapeHtml(caption)}</p>
          </a>
        `;
      })
      .join('');
    wireReelThumbnails();
    scheduleReelsScrollButtonUpdate();
  }

  async function loadPagefindHits(
    pagefindQuery: string,
    filters: PagefindFilters | undefined,
    scanLimit: number,
  ): Promise<PagefindResultData[]> {
    if (!pagefindModule) return [];
    const response = await pagefindModule.search(
      pagefindQuery,
      filters ? { filters } : {},
    );
    const slice = response.results.slice(0, scanLimit);
    return Promise.all(slice.map(async (result) => result.data()));
  }

  async function fetchPagefindResults(query: string): Promise<MergedResult[]> {
    await ensurePagefind();
    if (!pagefindModule) return [];

    const pagefindQuery = pagefindSearchQuery(query);

    for (const filters of PAGEFIND_GUIDE_FILTER_STRATEGIES) {
      const raw = await loadPagefindHits(pagefindQuery, filters, PAGEFIND_GUIDE_SCAN_LIMIT);
      const ranked = rankPagefindGuideHits(raw, query, indexByUrl);
      if (ranked.length > 0) return ranked;
    }

    const raw = await loadPagefindHits(pagefindQuery, undefined, PAGEFIND_GUIDE_SCAN_LIMIT);
    return rankPagefindGuideHits(raw, query, indexByUrl);
  }

  function fuzzyFallbackResults(query: string, pagefindResults: MergedResult[]): MergedResult[] {
    const topic = activeTopic;
    const searchQuery = expandQueryTypo(query);
    const boostSlugs = boostedSlugsForQuery(query);

    const boostedGuides = boostSlugs
      .map((slug) => options.guidesIndex.find((g) => g.slug === slug))
      .filter((g): g is GuideIndexEntry => Boolean(g));

    const fuseHits = ensureFuse()
      .search(searchQuery, { limit: 12 })
      .filter((hit) => (hit.score ?? 1) <= FUSE_MAX_SCORE)
      .map((hit) => hit.item)
      .filter((item) => {
        if (boostSlugs.includes(item.slug)) return true;
        return guideMatchesQueryMetadata(item, searchQuery);
      });

    const seen = new Set<string>();
    const merged: MergedResult[] = [];

    const addGuide = (guide: GuideIndexEntry): void => {
      if (topic && !guideMatchesTopic(guide, topic)) return;
      if (seen.has(guide.url)) return;
      seen.add(guide.url);
      merged.push({
        url: guide.url,
        title: guide.title,
        excerpt: highlightPlain(guide.description, query),
        categoria: guide.categoria,
      });
    };

    for (const guide of boostedGuides) addGuide(guide);
    for (const guide of fuseHits.filter((g) => !topic || guideMatchesTopic(g, topic))) {
      addGuide(guide);
    }

    for (const item of pagefindResults) {
      const key = guideUrlKey(item.url);
      const guide = indexByUrl.get(key);
      if (!guide || isReelOrOffsiteUrl(item.url)) continue;
      if (seen.has(guide.url)) continue;
      seen.add(guide.url);
      merged.push({
        url: guide.url,
        title: guide.title,
        excerpt: highlightPlain(stripTags(item.excerpt), query),
        categoria: guide.categoria,
      });
    }

    return sanitizeGuideResults(merged, indexByUrl).slice(0, 12);
  }

  function renderGuideResults(
    results: MergedResult[],
    query: string,
    reelsCount = 0,
  ): void {
    const count = results.length;
    if (count === 0) {
      searchResultsCount.textContent = '';
      searchResultsList.innerHTML = '';
      const hasQuery = Boolean(query);
      if (hasQuery && reelsCount > 0) {
        searchEmptyState.textContent = `No hay guías escritas para “${query}” — arriba tienes los Reels relacionados.`;
        searchEmptyState.classList.add('guias-search-empty--soft');
        searchEmptyState.hidden = false;
      } else if (hasQuery) {
        searchEmptyState.textContent = `No hay publicaciones para “${query}”`;
        searchEmptyState.classList.remove('guias-search-empty--soft');
        searchEmptyState.hidden = false;
      } else {
        searchEmptyState.textContent = '';
        searchEmptyState.classList.remove('guias-search-empty--soft');
        searchEmptyState.hidden = true;
      }
      return;
    }

    searchEmptyState.hidden = true;
    searchEmptyState.classList.remove('guias-search-empty--soft');
    searchResultsCount.textContent = formatResultsCount(count, query);

    searchResultsList.innerHTML = results
      .map((item) => {
        const categoria = item.categoria
          ? `<span class="caps guias-search-cat">${escapeHtml(item.categoria)}</span>`
          : '';
        const titleHtml = highlightPlain(item.title, query);
        const excerptHtml = item.excerpt.includes('<mark')
          ? item.excerpt
          : highlightPlain(stripTags(item.excerpt), query);
        return `
          <a href="${escapeHtml(item.url)}" class="card guide-card guias-search-card">
            ${categoria}
            <h3>${titleHtml}</h3>
            <p class="muted guias-search-excerpt">${excerptHtml}</p>
          </a>
        `;
      })
      .join('');
  }

  async function performSearch(rawQuery: string): Promise<void> {
    const query = rawQuery.trim();
    updateClearButton();

    if (!query && !activeTopic) {
      setSearching(false);
      reelsExpanded = false;
      renderReels([], '');
      renderGuideResults([], '', 0);
      return;
    }

    setSearching(true);

    const queryLabel = query || (activeTopic ? topicLabel(activeTopic) : '');
    const matchingReels = searchReels(query);
    const reelsCount = matchingReels.length;
    // When the user typed a search and Reels matched, open the section so
    // covers/titles are visible immediately (toggle still lets them collapse).
    renderReels(matchingReels, queryLabel, Boolean(query) && reelsCount > 0);
    wireReelsCarousel();
    scheduleReelsScrollButtonUpdate();

    const pagefindQuery = query || (activeTopic ? activeTopic : '');
    const pagefindResults = pagefindQuery ? await fetchPagefindResults(pagefindQuery) : [];
    let results: MergedResult[];

    const topicOnly = activeTopic;
    if (!query && topicOnly) {
      results = options.guidesIndex
        .filter((guide) => guideMatchesTopic(guide, topicOnly))
        .slice(0, 12)
        .map((guide) => ({
          url: guide.url,
          title: guide.title,
          excerpt: guide.description,
          categoria: guide.categoria,
        }));
    } else if (pagefindResults.length === 0) {
      results = fuzzyFallbackResults(query, pagefindResults);
    } else {
      results = sanitizeGuideResults(
        pagefindResults.slice(0, 12).map((item) => ({
          ...item,
          excerpt: highlightPlain(stripTags(item.excerpt), query),
        })),
        indexByUrl,
      );
    }

    results = filterGuideResultsByTopic(sanitizeGuideResults(results, indexByUrl));
    renderGuideResults(results, queryLabel, reelsCount);
  }

  searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
    void performSearch('');
  });

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      void performSearch(searchInput.value);
    }, 250);
  });

  searchInput.addEventListener('focus', () => {
    void ensurePagefind();
  });

  wireReelsCarousel();
  wireReelsCollapse();
  wireTopicFilters();
  updateClearButton();
}