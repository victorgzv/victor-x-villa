import Fuse from 'fuse.js';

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
}

type PagefindModule = {
  search: (query: string) => Promise<{
    results: Array<{ data: () => Promise<{ url: string; meta: { title?: string }; excerpt: string }> }>;
  }>;
};

export interface GuiasSearchOptions {
  guidesIndex: GuideIndexEntry[];
  reelsData?: ReelEntry[];
  showReels: boolean;
  hideSelectors: string[];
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

const INSTAGRAM_BADGE_ICON = (gradientId: string) =>
  `<svg class="instagram-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="${gradientId}" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FD5949"></stop>
        <stop offset="0.5" stop-color="#D6249F"></stop>
        <stop offset="1" stop-color="#285AEB"></stop>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="20" height="20" rx="6" stroke="url(#${gradientId})" stroke-width="2"></rect>
    <circle cx="12" cy="12" r="4.25" stroke="url(#${gradientId})" stroke-width="2"></circle>
    <circle cx="17.25" cy="6.75" r="1.1" fill="url(#${gradientId})"></circle>
  </svg>`;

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

export function queryTerms(query: string): string[] {
  return normalize(expandQueryTypo(query))
    .split(/[\s-]+/)
    .filter((t) => t.length >= 2);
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
  const terms = queryTerms(query);
  if (terms.length === 0) return false;
  return terms.every((term) => termMatchesInText(term, text));
}

function guideMetadataText(guide: GuideIndexEntry): string {
  const slugAsWords = guide.slug.replace(/-/g, ' ');
  return `${guide.title} ${slugAsWords} ${guide.categoria}`;
}

export function guideMatchesQueryMetadata(guide: GuideIndexEntry, query: string): boolean {
  return textMatchesQuery(guideMetadataText(guide), query);
}

function titleContainsQueryTerms(title: string, query: string): boolean {
  return textMatchesQuery(title, query);
}

function needsFuzzyFallback(pagefindResults: MergedResult[], query: string): boolean {
  if (pagefindResults.length === 0) return true;
  if (pagefindResults.length < 3) {
    return !pagefindResults.some((r) => titleContainsQueryTerms(r.title, query));
  }
  return !pagefindResults
    .slice(0, 5)
    .some((r) => titleContainsQueryTerms(r.title, query));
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

/** Pagefind also indexes Instagram reel custom records; guides UI must exclude them. */
export function isGuideSearchResultUrl(url: string, guidesByUrl: Map<string, GuideIndexEntry>): boolean {
  const key = url.replace(/\/$/, '');
  if (/instagram\.com\/reel\//i.test(url)) return false;
  if (!key.startsWith('/guias/')) return false;
  return guidesByUrl.has(key);
}

function mergedResultMatchesQuery(result: MergedResult, guide: GuideIndexEntry | undefined, query: string): boolean {
  const parts = [result.title, stripTags(result.excerpt), guide?.description ?? ''].filter(Boolean);
  return parts.some((part) => textMatchesQuery(part, query));
}

export function mountGuiasSearch(root: HTMLElement, options: GuiasSearchOptions): void {
  const input = root.querySelector<HTMLInputElement>('.guias-search-input');
  const clearBtn = root.querySelector<HTMLButtonElement>('.guias-search-clear');
  const panel = root.querySelector<HTMLElement>('.guias-search-panel');
  const reelsSection = root.querySelector<HTMLElement>('[data-reels-section]');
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

  const indexByUrl = new Map(options.guidesIndex.map((g) => [g.url.replace(/\/$/, ''), g]));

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
    if (!options.showReels || !options.reelsData?.length || query.length < 2) return [];
    const lower = normalize(query);
    return options.reelsData.filter((reel) => {
      const caption = normalize(reel.caption || '');
      const transcript = normalize(reel.transcript || '');
      return caption.includes(lower) || transcript.includes(lower);
    });
  }

  function updateReelsScrollButtons(): void {
    if (!reelsGrid || !reelsPrevBtn || !reelsNextBtn) return;
    const canScroll = reelsGrid.scrollWidth > reelsGrid.clientWidth + 4;
    if (!canScroll) {
      reelsPrevBtn.hidden = true;
      reelsNextBtn.hidden = true;
      return;
    }
    reelsPrevBtn.hidden = reelsGrid.scrollLeft <= 4;
    reelsNextBtn.hidden =
      reelsGrid.scrollLeft + reelsGrid.clientWidth >= reelsGrid.scrollWidth - 4;
  }

  function wireReelsCarousel(): void {
    if (!reelsGrid || !reelsPrevBtn || !reelsNextBtn) return;
    if (reelsGrid.dataset.carouselWired === 'true') return;
    reelsGrid.dataset.carouselWired = 'true';

    const scrollStep = () => Math.max(156, Math.round(reelsGrid.clientWidth * 0.8));

    reelsPrevBtn.addEventListener('click', () => {
      reelsGrid.scrollBy({ left: -scrollStep(), behavior: 'smooth' });
    });
    reelsNextBtn.addEventListener('click', () => {
      reelsGrid.scrollBy({ left: scrollStep(), behavior: 'smooth' });
    });
    reelsGrid.addEventListener('scroll', () => updateReelsScrollButtons(), { passive: true });
    window.addEventListener('resize', () => updateReelsScrollButtons());
  }

  function renderReels(reels: ReelEntry[]): void {
    if (!reelsSection || !reelsGrid) return;
    if (!options.showReels || reels.length === 0) {
      reelsSection.hidden = true;
      reelsGrid.innerHTML = '';
      updateReelsScrollButtons();
      return;
    }
    reelsSection.hidden = false;
    reelsGrid.innerHTML = reels
      .map((reel, index) => {
        const caption = reel.caption || 'Reel de Instagram';
        const altCaption = truncateByCodePoints(caption, 80);
        const gradientId = `ig-badge-${index}`;
        return `
          <a
            href="${escapeHtml(reel.permalink)}"
            target="_blank"
            rel="noopener noreferrer"
            class="reel-card"
            role="listitem"
          >
            <div class="reel-thumbnail">
              <img src="${escapeHtml(reel.thumbnailPath)}" alt="${escapeHtml(altCaption)}" loading="lazy" width="156" height="278" />
              <span class="reel-instagram-badge">${INSTAGRAM_BADGE_ICON(gradientId)}<span>Instagram</span></span>
              <div class="reel-play-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>
              </div>
            </div>
            <p class="reel-caption">${escapeHtml(caption)}</p>
          </a>
        `;
      })
      .join('');
  }

  async function fetchPagefindResults(query: string): Promise<MergedResult[]> {
    await ensurePagefind();
    if (!pagefindModule) return [];
    const response = await pagefindModule.search(query);
    const slice = response.results.slice(0, 20);
    const raw = await Promise.all(
      slice.map(async (result) => {
        const data = await result.data();
        const urlKey = data.url.replace(/\/$/, '');
        const url = `${urlKey}/`;
        const indexed = indexByUrl.get(urlKey);
        return {
          url,
          title: data.meta.title || indexed?.title || stripTags(data.excerpt).slice(0, 80),
          excerpt: data.excerpt,
          categoria: indexed?.categoria || '',
          indexed,
        };
      }),
    );

    return raw
      .filter((item) => isGuideSearchResultUrl(item.url, indexByUrl))
      .filter((item) => mergedResultMatchesQuery(item, item.indexed, query))
      .map(({ indexed: _indexed, ...item }) => item)
      .slice(0, 12);
  }

  function fuzzyFallbackResults(query: string, pagefindResults: MergedResult[]): MergedResult[] {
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
    for (const guide of fuseHits) addGuide(guide);

    for (const item of pagefindResults) {
      if (!isGuideSearchResultUrl(item.url, indexByUrl)) continue;
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      merged.push({
        ...item,
        excerpt: highlightPlain(stripTags(item.excerpt), query),
      });
    }

    return merged.slice(0, 12);
  }

  function renderGuideResults(results: MergedResult[], query: string): void {
    const count = results.length;
    if (count === 0) {
      searchResultsCount.textContent = '';
      searchResultsList.innerHTML = '';
      searchEmptyState.textContent = `No hay guías para “${query}”`;
      searchEmptyState.hidden = false;
      return;
    }

    searchEmptyState.hidden = true;
    const label = count === 1 ? 'resultado' : 'resultados';
    searchResultsCount.textContent = `${count} ${label} para “${query}”`;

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

    if (!query) {
      setSearching(false);
      renderReels([]);
      renderGuideResults([], '');
      return;
    }

    setSearching(true);

    const matchingReels = searchReels(query);
    renderReels(matchingReels);
    wireReelsCarousel();
    requestAnimationFrame(() => updateReelsScrollButtons());

    const expandedQuery = expandQueryTypo(query);
    const wasTypoExpanded = normalize(expandedQuery) !== normalize(query);
    const pagefindResults = await fetchPagefindResults(expandedQuery);
    let results = pagefindResults;

    if (wasTypoExpanded || needsFuzzyFallback(pagefindResults, expandedQuery)) {
      results = fuzzyFallbackResults(query, pagefindResults);
    } else {
      results = pagefindResults.slice(0, 12).map((item) => ({
        ...item,
        excerpt: highlightPlain(stripTags(item.excerpt), query),
      }));
    }

    renderGuideResults(results, query);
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
  updateClearButton();
}