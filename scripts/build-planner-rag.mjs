#!/usr/bin/env node
/**
 * Build-time Planner RAG index from written guides + Instagram Reels.
 * Regenerated on every Netlify build so Sync Instagram Reels commits are learned automatically.
 *
 * Optional: ENABLE_RAG_EMBEDDINGS=true + OPENAI_API_KEY → text-embedding-3-small vectors.
 */

import { readdir, readFile, writeFile, mkdir } from 'fs/promises';
import { join, basename, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const require = createRequire(import.meta.url);

const GUIAS_DIR = join(ROOT, 'src/content/guias');
const PAISES_DIR = join(ROOT, 'src/content/paises');
const REELS_DIR = join(ROOT, 'src/content/reels');
const OUT_FILE = join(ROOT, 'src/data/planner-rag-index.generated.json');
const EXCERPT_MAX = 420;
const BODY_SNIPPET_MAX = 900;

const ZONE_HINTS = [
  ['sukhumvit', /sukhumvit|asok|thonglor|phrom phong|ekkamai/i],
  ['silom', /silom|sathorn|sala daeng/i],
  ['siam', /siam|pratunam|chitlom|ratchaprasong/i],
  ['riverside', /riverside|chao phraya|iconsiam|wat arun|river/i],
  ['old-town', /khao san|ratoanakosin|grand palace|wat pho|casco antiguo|old town/i],
  ['chinatown', /chinatown|yaowarat|talat noi|song wat/i],
  ['ari', /\bari\b|phaya thai/i],
  ['ayutthaya', /ayutthaya|ayutaya/i],
  ['maeklong', /maeklong|amphawa|tren del mercado/i],
  ['chiang-mai', /chiang mai/i],
  ['chiang-rai', /chiang rai/i],
  ['phuket', /phuket/i],
  ['krabi', /krabi|ao nang/i],
  ['koh-lanta', /koh lanta|ko lanta/i],
  ['bangkok', /bangkok|\bbkk\b|\bdmk\b/i],
];

const INTEREST_HINTS = [
  ['templos', /templo|wat |palace|buda|budismo|grand palace/i],
  ['street-food', /street food|comida callejera|mercado|night market|yaowarat|chatuchak/i],
  ['cafes', /caf[eé]|coffee|cafeter/i],
  ['rooftops', /rooftop|sky ?bar|skyline|mahanakhon|vista/i],
  ['compras', /compra|shopping|mall|centro comercial|pratunam|chatuchak/i],
  ['masajes', /masaje|massage|spa|wellness|thai massage/i],
  ['excursion', /ayutthaya|maeklong|excursi[oó]n|day trip/i],
  ['playas', /playa|beach|isla|island|snorkel|ferry/i],
  ['norte', /norte|chiang mai|chiang rai|pai\b|doi /i],
  ['bangkok', /bangkok/i],
  ['vino', /vino|wine|bodega|enolog/i],
];

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}\s#-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { data: {}, body: content };
  const block = match[1];
  const body = content.slice(match[0].length);
  const data = {};
  const lines = block.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const keyMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*(.*)$/);
    if (!keyMatch) {
      i += 1;
      continue;
    }
    const [, key, raw] = keyMatch;
    const value = raw.trim();
    if (value === '' || value === '|' || value === '>') {
      // Possibly a nested list or block — collect indented `-` items
      const items = [];
      i += 1;
      while (i < lines.length) {
        const next = lines[i];
        if (/^\s*-\s+/.test(next)) {
          let item = next.replace(/^\s*-\s+/, '').trim();
          if (
            (item.startsWith('"') && item.endsWith('"')) ||
            (item.startsWith("'") && item.endsWith("'"))
          ) {
            item = item.slice(1, -1);
          }
          // Skip FAQ objects (- q: ...) — only keep plain string lists (keywords)
          if (!/^[a-zA-Z_]+:/.test(item)) items.push(item);
          i += 1;
          continue;
        }
        if (/^\s+[a-zA-Z_]/.test(next) && items.length === 0) {
          // nested mapping under key — skip until dedent
          i += 1;
          continue;
        }
        break;
      }
      if (items.length) data[key] = items;
      else data[key] = value === '|' || value === '>' ? '' : value;
      continue;
    }
    let parsed = value;
    if (
      (parsed.startsWith('"') && parsed.endsWith('"')) ||
      (parsed.startsWith("'") && parsed.endsWith("'"))
    ) {
      parsed = parsed.slice(1, -1);
    } else if (parsed === 'true') parsed = true;
    else if (parsed === 'false') parsed = false;
    data[key] = parsed;
    i += 1;
  }
  return { data, body };
}

function stripMarkdown(md) {
  return String(md || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*]\([^)]*\)/g, (m) => m.replace(/\[|\]|\([^)]*\)/g, ' '))
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~`>#|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectTags(text, hints) {
  const out = [];
  for (const [tag, re] of hints) {
    if (re.test(text)) out.push(tag);
  }
  return out;
}

function loadExclusions() {
  try {
    return require('./reel-exclusions.mjs');
  } catch {
    return { isExcludedReelRecord: () => false };
  }
}

async function loadPaises() {
  const map = new Map();
  const files = await readdir(PAISES_DIR).catch(() => []);
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const id = basename(file, '.json');
    const json = JSON.parse(await readFile(join(PAISES_DIR, file), 'utf-8'));
    map.set(id, json);
  }
  return map;
}

async function embedTexts(texts, apiKey, baseUrl) {
  const url = `${(baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')}/embeddings`;
  const out = [];
  const batchSize = 64;
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: batch,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`embeddings failed: ${res.status} ${errText.slice(0, 200)}`);
    }
    const json = await res.json();
    const rows = Array.isArray(json.data) ? json.data : [];
    rows.sort((a, b) => a.index - b.index);
    for (const row of rows) out.push(row.embedding);
  }
  return out;
}

async function main() {
  const paises = await loadPaises();
  const { isExcludedReelRecord } = loadExclusions();
  const chunks = [];

  const guiaFiles = await readdir(GUIAS_DIR);
  for (const file of guiaFiles) {
    if (!file.endsWith('.md')) continue;
    const raw = await readFile(join(GUIAS_DIR, file), 'utf-8');
    const { data: fm, body } = parseFrontmatter(raw);
    if (fm.draft === true) continue;
    const slug = String(fm.slug || basename(file, '.md'));
    const pais = paises.get(fm.pais);
    if (!pais || !fm.title) continue;

    const keywords = Array.isArray(fm.keywords) ? fm.keywords.map(String) : [];
    const plain = stripMarkdown(body);
    const excerpt = String(fm.excerpt || plain.slice(0, EXCERPT_MAX)).slice(0, EXCERPT_MAX);
    const haystack = `${fm.title}\n${excerpt}\n${keywords.join(' ')}\n${plain.slice(0, BODY_SNIPPET_MAX)}`;
    const zones = detectTags(haystack, ZONE_HINTS);
    const interestTags = detectTags(haystack, INTEREST_HINTS);
    const tags = [...new Set([...keywords.map((k) => normalize(k)).filter(Boolean), ...interestTags, ...zones])];
    const published = String(fm.published || fm.updated || '');
    const url = `/guias/${pais.slug}/${slug}/`;

    chunks.push({
      id: `guide:${slug}`,
      type: 'guide',
      title: String(fm.title),
      url,
      tags,
      zones,
      excerpt,
      text: normalize(`${fm.title} ${excerpt} ${keywords.join(' ')} ${plain.slice(0, BODY_SNIPPET_MAX)}`),
      publishedAt: published ? new Date(published).toISOString() : null,
      sourcePath: `src/content/guias/${file}`,
    });
  }

  const reelFiles = await readdir(REELS_DIR).catch(() => []);
  for (const file of reelFiles) {
    if (!file.endsWith('.json')) continue;
    const reel = JSON.parse(await readFile(join(REELS_DIR, file), 'utf-8'));
    if (isExcludedReelRecord(reel)) continue;
    const caption = String(reel.caption || '');
    const transcript = String(reel.transcript || '');
    // Prefer curated thematic metadata from PR #17 (title/topics/places/keywords/summary).
    const curatedTitle = String(reel.title || '').trim();
    const curatedSummary = String(reel.summary || '').trim();
    const curatedTopics = Array.isArray(reel.topics) ? reel.topics.map(String) : [];
    const curatedPlaces = Array.isArray(reel.places) ? reel.places.map(String) : [];
    const curatedKeywords = Array.isArray(reel.keywords) ? reel.keywords.map(String) : [];
    const title =
      curatedTitle ||
      caption
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l && !l.startsWith('#') && !l.startsWith('http') && !l.startsWith('Sígueme'))
        ?.slice(0, 110) ||
      `Reel ${reel.id}`;
    const curatedBlob = [
      curatedTitle,
      curatedSummary,
      curatedTopics.join(' '),
      curatedPlaces.join(' '),
      curatedKeywords.join(' '),
    ]
      .filter(Boolean)
      .join('\n');
    const haystack = `${curatedBlob}\n${caption}\n${transcript}`;
    const zonesFromText = detectTags(haystack, ZONE_HINTS);
    const zonesFromPlaces = detectTags(curatedPlaces.join(' '), ZONE_HINTS);
    const zones = [...new Set([...zonesFromText, ...zonesFromPlaces])];
    const interestTags = detectTags(haystack, INTEREST_HINTS);
    const hashtags = [...haystack.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => normalize(m[1]));
    const curatedTagNorm = [...curatedTopics, ...curatedKeywords, ...curatedPlaces]
      .map((t) => normalize(t))
      .filter(Boolean);
    const tags = [
      ...new Set([...interestTags, ...zones, ...hashtags, ...curatedTagNorm]),
    ];
    const excerpt = (curatedSummary || `${caption} ${transcript}`)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, EXCERPT_MAX);
    const publishedAt = reel.timestamp
      ? new Date(String(reel.timestamp).replace(/([+-]\d{2})(\d{2})$/, '$1:$2')).toISOString()
      : null;

    chunks.push({
      id: `reel:${reel.id}`,
      type: 'reel',
      title,
      url: String(reel.permalink || ''),
      tags,
      zones,
      places: curatedPlaces,
      topics: curatedTopics,
      keywords: curatedKeywords,
      excerpt,
      text: normalize(
        `${title} ${curatedSummary} ${curatedTopics.join(' ')} ${curatedPlaces.join(' ')} ${curatedKeywords.join(' ')} ${caption} ${transcript}`,
      ),
      publishedAt,
      sourcePath: `src/content/reels/${file}`,
      thumbnailPath: reel.thumbnailPath || null,
      curated: Boolean(curatedTitle || curatedTopics.length || curatedPlaces.length),
    });
  }

  chunks.sort((a, b) => a.id.localeCompare(b.id));

  const enableEmbeddings =
    process.env.ENABLE_RAG_EMBEDDINGS === 'true' && Boolean(process.env.OPENAI_API_KEY);

  if (enableEmbeddings) {
    console.log(`🧠 Computing embeddings for ${chunks.length} chunks…`);
    const inputs = chunks.map(
      (c) => `${c.title}\n${c.excerpt}\n${c.tags.join(' ')}`.slice(0, 2000),
    );
    const vectors = await embedTexts(
      inputs,
      process.env.OPENAI_API_KEY,
      process.env.OPENAI_BASE_URL,
    );
    for (let i = 0; i < chunks.length; i++) {
      chunks[i].embedding = vectors[i];
    }
  }

  const payload = {
    version: 2,
    generatedAt: new Date().toISOString(),
    embeddings: enableEmbeddings,
    embeddingModel: enableEmbeddings ? 'text-embedding-3-small' : null,
    counts: {
      total: chunks.length,
      guides: chunks.filter((c) => c.type === 'guide').length,
      reels: chunks.filter((c) => c.type === 'reel').length,
      curatedReels: chunks.filter((c) => c.type === 'reel' && c.curated).length,
    },
    chunks,
  };

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(payload), 'utf-8');
  console.log(
    `✅ Planner RAG index → ${OUT_FILE.replace(ROOT + '/', '')} (${payload.counts.guides} guides, ${payload.counts.reels} reels${enableEmbeddings ? ', with embeddings' : ''})`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
