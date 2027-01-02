/**
 * Hybrid planner RAG: accent-insensitive BM25/TF-IDF + interest/zone tag boosts
 * + recency. Optional cosine blend when the build index includes embeddings and
 * OPENAI_API_KEY is available at runtime.
 */
import generatedIndex from '../../data/planner-rag-index.generated.json' with {
  type: 'json',
};
import type { TripAnswers } from './types.ts';
import { labelForInterest } from './constants.ts';
import { plannerEnv } from './env.ts';

export type RagChunkType = 'guide' | 'reel';

export interface PlannerRagChunk {
  id: string;
  type: RagChunkType;
  title: string;
  url: string;
  tags: string[];
  zones: string[];
  excerpt: string;
  text: string;
  publishedAt: string | null;
  sourcePath?: string;
  thumbnailPath?: string | null;
  embedding?: number[];
  /** Curated Reel metadata (PR #17). */
  places?: string[];
  topics?: string[];
  keywords?: string[];
  curated?: boolean;
}

export interface PlannerRagIndex {
  version: number;
  generatedAt: string;
  embeddings: boolean;
  embeddingModel: string | null;
  counts: {
    total: number;
    guides: number;
    reels: number;
    curatedReels?: number;
  };
  chunks: PlannerRagChunk[];
}

export interface RetrievedChunk extends PlannerRagChunk {
  score: number;
  reasons: string[];
}

const STOP = new Set([
  'de',
  'la',
  'el',
  'en',
  'y',
  'a',
  'los',
  'las',
  'un',
  'una',
  'del',
  'para',
  'con',
  'por',
  'que',
  'se',
  'su',
  'al',
  'es',
  'lo',
  'como',
  'mas',
  'más',
  'the',
  'and',
  'or',
  'to',
  'of',
  'in',
]);

const INTEREST_QUERY: Record<string, string[]> = {
  templos: ['templos', 'wat', 'palace', 'buda', 'grand palace', 'casco antiguo'],
  'street-food': ['street food', 'comida callejera', 'mercado', 'night market', 'yaowarat'],
  cafes: ['cafe', 'cafeteria', 'coffee', 'cafes'],
  rooftops: ['rooftop', 'sky bar', 'skyline', 'mahanakhon'],
  compras: ['compras', 'shopping', 'mall', 'chatuchak', 'pratunam'],
  masajes: ['masaje', 'massage', 'spa', 'wellness'],
  excursion: ['ayutthaya', 'maeklong', 'excursion', 'day trip'],
  playas: ['playa', 'beach', 'isla', 'phuket', 'krabi', 'lanta'],
  norte: ['chiang mai', 'chiang rai', 'pai', 'norte'],
  bangkok: ['bangkok', 'bts', 'mrt'],
};

const STAY_ZONE: Record<string, string[]> = {
  sukhumvit: ['sukhumvit', 'asok', 'thonglor'],
  silom: ['silom', 'sathorn'],
  riverside: ['riverside', 'chao phraya', 'iconsiam'],
  siam: ['siam', 'pratunam'],
  'old-town': ['khao san', 'old town', 'ratoanakosin', 'grand palace'],
  unknown: [],
};

let cachedIndex: PlannerRagIndex | null = null;
let idfCache: Map<string, number> | null = null;
let avgDl = 0;

function emptyIndex(): PlannerRagIndex {
  return {
    version: 0,
    generatedAt: '',
    embeddings: false,
    embeddingModel: null,
    counts: { total: 0, guides: 0, reels: 0 },
    chunks: [],
  };
}

export function normalizeRagText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}\s#-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(text: string): string[] {
  return normalizeRagText(text)
    .split(/[\s/#_-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP.has(t));
}

function rebuildIdf(index: PlannerRagIndex): void {
  const df = new Map<string, number>();
  let totalLen = 0;
  for (const chunk of index.chunks) {
    const tokens = tokenize(chunk.text || `${chunk.title} ${chunk.excerpt}`);
    totalLen += Math.max(1, tokens.length);
    for (const t of new Set(tokens)) df.set(t, (df.get(t) || 0) + 1);
  }
  const N = Math.max(1, index.chunks.length);
  idfCache = new Map();
  for (const [term, freq] of df) {
    idfCache.set(term, Math.log(1 + (N - freq + 0.5) / (freq + 0.5)));
  }
  avgDl = totalLen / N;
}

export function getPlannerRagIndex(): PlannerRagIndex {
  if (cachedIndex?.chunks) return cachedIndex;
  const idx = (generatedIndex as PlannerRagIndex) || emptyIndex();
  cachedIndex = Array.isArray(idx.chunks) ? idx : emptyIndex();
  rebuildIdf(cachedIndex);
  return cachedIndex;
}

function bm25Score(queryTerms: string[], docText: string): number {
  if (!queryTerms.length || !idfCache) return 0;
  const docs = tokenize(docText);
  if (!docs.length) return 0;
  const tf = new Map<string, number>();
  for (const t of docs) tf.set(t, (tf.get(t) || 0) + 1);
  const k1 = 1.2;
  const b = 0.75;
  const dl = docs.length;
  let score = 0;
  for (const term of queryTerms) {
    const f = tf.get(term) || 0;
    if (!f) continue;
    const idf = idfCache.get(term) || 0;
    score +=
      idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (dl / Math.max(avgDl, 1)))));
  }
  return score;
}

function daysSince(iso: string | null): number {
  if (!iso) return 365;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 365;
  return Math.max(0, (Date.now() - t) / (1000 * 60 * 60 * 24));
}

function recencyBoost(iso: string | null): number {
  const d = daysSince(iso);
  if (d <= 30) return 1.4;
  if (d <= 90) return 1.15;
  if (d <= 180) return 1.05;
  if (d <= 365) return 1.0;
  return 0.9;
}

function cosine(a: number[], b: number[]): number {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function buildRetrievalQuery(answers: TripAnswers): string {
  const parts: string[] = [];
  if (answers.mode === 'bangkok') {
    parts.push('bangkok', 'bts', 'mrt');
    parts.push(...(STAY_ZONE[answers.stayArea] || []));
  } else {
    parts.push('tailandia', 'thailand');
  }
  for (const interest of answers.interests) {
    parts.push(labelForInterest(answers.mode, interest));
    parts.push(...(INTEREST_QUERY[interest] || [interest]));
  }
  if (answers.note.trim()) parts.push(answers.note);
  parts.push(answers.budget, answers.pace, answers.companion);
  if (answers.month && answers.month !== 'Aún no lo sé') parts.push(answers.month);
  return parts.join(' ');
}

async function maybeQueryEmbedding(query: string): Promise<number[] | null> {
  const index = getPlannerRagIndex();
  if (!index.embeddings) return null;
  const apiKey = plannerEnv.openaiApiKey();
  if (!apiKey) return null;
  try {
    const base = (plannerEnv.openaiBaseUrl() || 'https://api.openai.com/v1').replace(
      /\/$/,
      '',
    );
    const res = await fetch(`${base}/embeddings`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: index.embeddingModel || 'text-embedding-3-small',
        input: query.slice(0, 2000),
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    return json.data?.[0]?.embedding ?? null;
  } catch {
    return null;
  }
}

export function retrieveForAnswersSync(
  answers: TripAnswers,
  options: { limit?: number; queryEmbedding?: number[] | null } = {},
): RetrievedChunk[] {
  const index = getPlannerRagIndex();
  if (!index.chunks.length) return [];
  const limit = options.limit ?? 16;
  const query = buildRetrievalQuery(answers);
  const queryTerms = tokenize(query);
  const interestSet = new Set(answers.interests.map(String));
  const stayTags = new Set(STAY_ZONE[answers.stayArea] || []);
  const bangkokOnly = answers.mode === 'bangkok';

  const scored: RetrievedChunk[] = [];
  for (const chunk of index.chunks) {
    const curatedExtra = [
      ...(chunk.topics || []),
      ...(chunk.places || []),
      ...(chunk.keywords || []),
    ].join(' ');
    const doc = `${chunk.title} ${chunk.excerpt} ${chunk.tags.join(' ')} ${chunk.zones.join(' ')} ${curatedExtra} ${chunk.text}`;
    let score = bm25Score(queryTerms, doc);
    const reasons: string[] = [];
    if (score > 0) reasons.push('lexical');

    // Strong boost for curated Reel topic/place/keyword metadata.
    if (chunk.curated || chunk.topics?.length || chunk.places?.length) {
      score += 0.55;
      reasons.push('curated');
    }

    let tagHits = 0;
    const tagPool = [
      ...chunk.tags,
      ...(chunk.topics || []),
      ...(chunk.keywords || []),
      ...(chunk.places || []),
    ];
    for (const tag of tagPool) {
      const n = normalizeRagText(tag);
      if (interestSet.has(n) || [...interestSet].some((i) => n.includes(i) || i.includes(n))) {
        tagHits += 1;
      }
      for (const interest of answers.interests) {
        for (const syn of INTEREST_QUERY[interest] || []) {
          const sn = normalizeRagText(syn);
          if (n.includes(sn) || sn.includes(n)) tagHits += 0.5;
        }
      }
    }
    if (tagHits > 0) {
      score += tagHits * 1.45;
      reasons.push('tags');
    }

    let zoneHits = 0;
    const placeZones = [...chunk.zones, ...(chunk.places || [])];
    for (const z of placeZones) {
      const nz = normalizeRagText(z);
      if ([...stayTags].some((s) => nz.includes(s) || s.includes(nz))) zoneHits += 1;
      if (
        bangkokOnly &&
        (nz.includes('bangkok') || nz.includes('chinatown') || nz.includes('siam'))
      ) {
        zoneHits += 0.25;
      }
    }
    if (zoneHits > 0) {
      score += zoneHits * 1.2;
      reasons.push('zones');
    }

    if (bangkokOnly) {
      const nonBkk = chunk.zones.some((z) =>
        /chiang|phuket|krabi|lanta|pai\b|playa|koh /.test(normalizeRagText(z)),
      );
      const mentionsAyutthaya =
        chunk.zones.includes('ayutthaya') || /ayutthaya/.test(chunk.text);
      if (nonBkk && !(answers.interests.includes('excursion') && mentionsAyutthaya)) {
        score *= 0.35;
        reasons.push('bangkok-filter');
      }
    }

    const rb = recencyBoost(chunk.publishedAt);
    if (rb !== 1) reasons.push('recency');
    score *= rb;

    if (options.queryEmbedding && chunk.embedding?.length) {
      const sim = cosine(options.queryEmbedding, chunk.embedding);
      if (sim > 0.15) {
        score += sim * 6;
        reasons.push('embedding');
      }
    }

    if (score > 0.05) {
      scored.push({ ...chunk, score, reasons: [...new Set(reasons)] });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const picked: RetrievedChunk[] = [];
  let guides = 0;
  let reels = 0;
  const maxGuides = Math.ceil(limit * 0.6);
  const maxReels = Math.ceil(limit * 0.55);
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (item.type === 'guide') {
      if (guides >= maxGuides) continue;
      guides += 1;
    } else {
      if (reels >= maxReels) continue;
      reels += 1;
    }
    picked.push(item);
  }
  if (picked.length < limit) {
    for (const item of scored) {
      if (picked.length >= limit) break;
      if (picked.some((p) => p.id === item.id)) continue;
      picked.push(item);
    }
  }
  return picked;
}

export async function retrieveForAnswers(
  answers: TripAnswers,
  options: { limit?: number } = {},
): Promise<RetrievedChunk[]> {
  const query = buildRetrievalQuery(answers);
  const queryEmbedding = await maybeQueryEmbedding(query);
  return retrieveForAnswersSync(answers, {
    limit: options.limit ?? 16,
    queryEmbedding,
  });
}

export function formatChunksForPrompt(chunks: RetrievedChunk[]): string {
  if (!chunks.length) return '';
  return chunks
    .map((c, i) => {
      const kind = c.type === 'guide' ? 'Guía' : 'Reel';
      const meta = [
        ...c.zones,
        ...(c.places || []),
        ...(c.topics || []),
        ...c.tags,
      ]
        .slice(0, 14)
        .join(', ');
      return `[${i + 1}] ${kind}: ${c.title}\nURL: ${c.url}\nZonas/tags: ${meta}\nNota: ${c.excerpt.slice(0, 280)}`;
    })
    .join('\n\n');
}

export function chunksToRelatedSources(chunks: RetrievedChunk[]): Array<{
  type: RagChunkType;
  title: string;
  url: string;
  excerpt: string;
}> {
  return chunks.slice(0, 12).map((c) => ({
    type: c.type,
    title: c.title,
    url: c.url,
    excerpt: c.excerpt.slice(0, 180),
  }));
}

/** Test helper: clear caches after regenerating the index. */
export function resetPlannerRagCache(): void {
  cachedIndex = null;
  idfCache = null;
  avgDl = 0;
}

/** Free-text retrieve for unit tests / debugging. */
export function retrieveForQuery(
  query: string,
  options: { limit?: number; mode?: TripAnswers['mode'] } = {},
): RetrievedChunk[] {
  const answers: TripAnswers = {
    mode: options.mode || 'bangkok',
    duration: options.mode === 'thailand' ? '8-10' : '3',
    month: 'Aún no lo sé',
    companion: 'pareja',
    budget: 'equilibrado',
    pace: 'equilibrado',
    experience: 'first',
    stayArea: 'unknown',
    returnFrom: 'bangkok',
    returnCity: '',
    interests: [],
    note: query,
  };
  const nq = normalizeRagText(query);
  if (/rooftop|sky/.test(nq)) answers.interests.push('rooftops');
  if (/street.?food|comida callejera|mercado/.test(nq)) {
    answers.interests.push('street-food');
  }
  if (/masaje|massage|spa/.test(nq)) answers.interests.push('masajes');
  if (/ayutthaya/.test(nq)) answers.interests.push('excursion');
  if (/cafe|cafeter/.test(nq)) answers.interests.push('cafes');
  return retrieveForAnswersSync(answers, { limit: options.limit ?? 12 });
}
