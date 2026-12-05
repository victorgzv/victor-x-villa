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

function normalize(text: string): string {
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

function boostedSlugsForQuery(query: string): string[] {
  const compact = normalize(query).replace(/\s+/g, '');
  return SLUG_BOOSTS[compact] ?? [];
}

function expandQueryTypo(query: string): string {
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

function queryTerms(query: string): string[] {
  return normalize(expandQueryTypo(query))
    .split(/[\s-]+/)
    .filter((t) => t.length >= 2);
}

function titleContainsQueryTerms(title: string, query: string): boolean {
  const terms = queryTerms(query);
  if (terms.length === 0) return true;
  const normTitle = normalize(title);
  return terms.some((term) => normTitle.includes(term));
}

function needsFuzzyFallback(pagefindResults: MergedResult[], query: string): boolean {
  if (pagefindResults.length < 3) return true;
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

function highlightPlain(text: string, query: string): string {
  const safe = escapeHtml(text);
  const terms = [...new Set(queryTerms(query))].sort((a, b) => b.length - a.length);
  let html = safe;
  for (const term of terms) {
    const re = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    html = html.replace(re, '<mark class="guias-search-mark">$1</mark>');
  }
  return html;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function mountGuiasSearch(root: HTMLElement, options: GuiasSearchOptions): void {
  const input = root.querySelector<HTMLInputElement>('.guias-search-input');
  const clearBtn = root.querySelector<HTMLButtonElement>('.guias-search-clear');
  const panel = root.querySelector<HTMLElement>('.guias-search-panel');
  const reelsSection = root.querySelector<HTMLElement>('[data-reels-section]');
  const reelsGrid = root.querySelector<HTMLElement>('[data-reels-grid]');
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
  let fuse: Fuse<GuideIndexEntry & { compactTitle?: string }> | null = null;
  let searchTimeout: ReturnType<typeof setTimeout> | undefined;

  const indexByUrl = new Map(options.guidesIndex.map((g) => [g.url.replace(/\/$/, ''), g]));

  function ensureFuse(): Fuse<GuideIndexEntry & { compactTitle?: string }> {
    if (!fuse) {
      const fuseIndex = options.guidesIndex.map((g) => ({
        ...g,
        compactTitle: normalize(g.title).replace(/\s+/g, ''),
      }));
      fuse = new Fuse(fuseIndex, {
        keys: [
          { name: 'title', weight: 0.65 },
          { name: 'compactTitle', weight: 0.2 },
          { name: 'description', weight: 0.15 },
        ],
        threshold: 0.42,
        ignoreLocation: true,
        minMatchCharLength: 2,
      }) as Fuse<GuideIndexEntry & { compactTitle?: string }>;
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
    return options.reelsData
      .filter((reel) => {
        const caption = normalize(reel.caption || '');
        const transcript = normalize(reel.transcript || '');
        return caption.includes(lower) || transcript.includes(lower);
      })
      .slice(0, 12);
  }

  function renderReels(reels: ReelEntry[]): void {
    if (!reelsSection || !reelsGrid) return;
    if (!options.showReels || reels.length === 0) {
      reelsSection.hidden = true;
      reelsGrid.innerHTML = '';
      return;
    }
    reelsSection.hidden = false;
    reelsGrid.innerHTML = reels
      .map((reel) => {
        const caption = reel.caption || 'Reel de Instagram';
        const shortCaption = caption.length > 60 ? `${caption.slice(0, 60)}…` : caption;
        return `
          <a href="${escapeHtml(reel.permalink)}" target="_blank" rel="noopener noreferrer" class="reel-card">
            <div class="reel-thumbnail">
              <img src="${escapeHtml(reel.thumbnailPath)}" alt="${escapeHtml(shortCaption)}" loading="lazy" />
              <div class="reel-play-icon" aria-hidden="true">▶</div>
            </div>
            <div class="reel-caption">${escapeHtml(shortCaption)}</div>
          </a>
        `;
      })
      .join('');
  }

  async function fetchPagefindResults(query: string): Promise<MergedResult[]> {
    await ensurePagefind();
    if (!pagefindModule) return [];
    const response = await pagefindModule.search(query);
    const slice = response.results.slice(0, 12);
    return Promise.all(
      slice.map(async (result) => {
        const data = await result.data();
        const url = data.url.replace(/\/$/, '') + '/';
        const indexed = indexByUrl.get(data.url.replace(/\/$/, ''));
        return {
          url,
          title: data.meta.title || indexed?.title || stripTags(data.excerpt).slice(0, 80),
          excerpt: data.excerpt,
          categoria: indexed?.categoria || '',
        };
      }),
    );
  }

  function mergeWithFuzzy(pagefindResults: MergedResult[], query: string): MergedResult[] {
    const searchQuery = expandQueryTypo(query);
    let fuzzy = ensureFuse()
      .search(searchQuery, { limit: 10 })
      .map((hit) => hit.item);

    const boostSlugs = boostedSlugsForQuery(query);
    if (boostSlugs.length > 0) {
      const boosted = boostSlugs
        .map((slug) => options.guidesIndex.find((g) => g.slug === slug))
        .filter((g): g is GuideIndexEntry => Boolean(g));
      const rest = fuzzy.filter((item) => !boostSlugs.includes(item.slug));
      fuzzy = [...boosted, ...rest];
    }

    const seen = new Set<string>();
    const merged: MergedResult[] = [];

    for (const item of fuzzy) {
      const url = item.url;
      if (seen.has(url)) continue;
      seen.add(url);
      merged.push({
        url,
        title: item.title,
        excerpt: highlightPlain(item.description, query),
        categoria: item.categoria,
      });
    }

    for (const item of pagefindResults) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      merged.push(item);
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

    const expandedQuery = expandQueryTypo(query);
    const wasTypoExpanded = normalize(expandedQuery) !== normalize(query);
    let pagefindResults = await fetchPagefindResults(expandedQuery);
    let results = pagefindResults;

    if (wasTypoExpanded || needsFuzzyFallback(pagefindResults, expandedQuery)) {
      results = mergeWithFuzzy(pagefindResults, expandedQuery);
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

  updateClearButton();
}