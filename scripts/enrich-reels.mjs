#!/usr/bin/env node
/**
 * Enrich Instagram reel JSON with curated thematic metadata:
 * title, topics, places, keywords, summary.
 *
 * Prefer OpenAI when OPENAI_API_KEY is set; otherwise use a deterministic
 * Spanish travel lexicon so CI / local runs never fail without the secret.
 *
 * Usage:
 *   node scripts/enrich-reels.mjs              # only missing fields
 *   node scripts/enrich-reels.mjs --force      # re-enrich all
 *   node scripts/enrich-reels.mjs --dry-run
 *   node scripts/enrich-reels.mjs --id=123
 */

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REELS_DIR = join(ROOT, 'src/content/reels');

const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const DRY_RUN = args.has('--dry-run');
const ONLY_ID = [...args].find((a) => a.startsWith('--id='))?.slice(5) ?? null;

const OPENAI_API_KEY = (process.env.OPENAI_API_KEY || '').trim();
const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(
  /\/$/,
  '',
);
const OPENAI_MODEL = (process.env.OPENAI_REEL_ENRICH_MODEL || 'gpt-4o-mini').trim();

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function uniq(values) {
  const seen = new Set();
  const out = [];
  for (const value of values) {
    const cleaned = String(value || '').trim();
    if (!cleaned) continue;
    const key = normalize(cleaned);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function asList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((v) => String(v ?? '').trim()).filter(Boolean);
}

function hasCuratedMetadata(reel) {
  return Boolean(
    String(reel.title || '').trim() ||
      String(reel.summary || '').trim() ||
      asList(reel.topics).length ||
      asList(reel.places).length ||
      asList(reel.keywords).length,
  );
}

/** Places / venues commonly featured on the account. */
const PLACE_RULES = [
  { label: 'Bangkok', patterns: [/\bbangkok\b/, /\bbkk\b/, /\bbanco\b/] },
  { label: 'Chiang Mai', patterns: [/\bchiang\s*mai\b/, /\bchiangmai\b/] },
  { label: 'Chiang Rai', patterns: [/\bchiang\s*rai\b/, /\bchiangrai\b/] },
  { label: 'Phuket', patterns: [/\bphuket\b/] },
  { label: 'Krabi', patterns: [/\bkrabi\b/] },
  { label: 'Koh Lanta', patterns: [/\bkoh\s*lanta\b/, /\bko\s*lanta\b/, /\bkohlanta\b/] },
  { label: 'Koh Phi Phi', patterns: [/\bphi\s*phi\b/, /\bkho\s*phi\s*phi\b/, /\bkoh\s*phi\s*phi\b/] },
  { label: 'Pai', patterns: [/\bpai\b/] },
  { label: 'Ayutthaya', patterns: [/\bayutthaya\b/, /\bayutaya\b/, /\bayuthaya\b/] },
  { label: 'Khao Yai', patterns: [/\bkhao\s*yai\b/, /\bkaohyai\b/, /\bkhaoyai\b/] },
  { label: 'Khao Sok', patterns: [/\bkhao\s*sok\b/] },
  { label: 'Kanchanaburi', patterns: [/\bkanchanaburi\b/] },
  { label: 'Erawan', patterns: [/\berawan\b/] },
  { label: 'Hua Hin', patterns: [/\bhua\s*hin\b/] },
  { label: 'Pattaya', patterns: [/\bpattaya\b/] },
  { label: 'Sukhothai', patterns: [/\bsukhothai\b/] },
  { label: 'Tailandia', patterns: [/\btailandia\b/, /\bthailand\b/] },
  { label: 'Vietnam', patterns: [/\bvietnam\b/] },
  { label: 'Wat Pho', patterns: [/\bwat\s*pho\b/, /\bwatpo\b/, /\bwatapo\b/] },
  { label: 'Wat Arun', patterns: [/\bwat\s*arun\b/] },
  { label: 'Yaowarat', patterns: [/\byaowarat\b/, /\bbarrio chino\b/, /\bchinatown\b/] },
  { label: 'Chatuchak', patterns: [/\bchatuchak\b/, /\bjj market\b/] },
  { label: 'Sukhumvit', patterns: [/\bsukhumvit\b/] },
  { label: 'Silom', patterns: [/\bsilom\b/] },
  { label: 'Siam', patterns: [/\bsiam\b/] },
  { label: 'MBK', patterns: [/\bmbk\b/] },
  { label: 'Mahanakhon', patterns: [/\bmahanakhon\b/, /\bmaha\s*nakhon\b/] },
  { label: 'Lumphini', patterns: [/\blumphini\b/, /\blumpini\b/] },
  { label: 'Tha Tien', patterns: [/\btha\s*tien\b/] },
  { label: 'Soi Nana', patterns: [/\bsoi\s*nana\b/] },
  { label: 'GranMonte', patterns: [/\bgran\s*monte\b/, /\bgranmonte\b/] },
  { label: 'VinCotto', patterns: [/\bvincotto\b/] },
  { label: 'Aeropuerto de Bangkok', patterns: [/\baeropuerto\b/, /\bsuvarnabhumi\b/, /\bdon\s*mueang\b/] },
];

/**
 * Thematic cues. Wine terms only fire with vineyard/winery context — never from
 * the Spanish verb "vino" (=venir) alone.
 */
const TOPIC_RULES = [
  {
    topic: 'vino',
    keywords: ['vino', 'vinos', 'viñedo', 'viñedos', 'bodega', 'enología', 'cata de vinos'],
    // Require vineyard/winery cues — never fire on the verb "vino" or a passing
    // "maridaje de vinos" at an unrelated restaurant.
    require: [
      /\bgran\s*monte\b/,
      /\bgranmonte\b/,
      /\bvi[nñ]edo/,
      /\bvineyard\b/,
      /\bwinery\b/,
      /\bbodega\b/,
      /\ben[oó]log/,
      /\bvinotailand/,
      /\bvincotto\b/,
      /\bvinos?\s+tailand/,
      /\bvino\s+tailand/,
    ],
  },
  {
    topic: 'comida',
    keywords: ['comida', 'gastronomía', 'restaurante', 'cocina'],
    any: [
      /\bcomida\b/,
      /\bgastronom/,
      /\brestaurante\b/,
      /\bcocina\b/,
      /\bmen[uú]\b/,
      /\bcenar\b/,
      /\balmorzar\b/,
      /\bdesayun/,
      /\bstreet\s*food\b/,
      /\bfoodie\b/,
      /\bthaifood\b/,
      /\bhot\s*pot\b/,
      /\bhotpot\b/,
    ],
  },
  {
    topic: 'street food',
    keywords: ['street food', 'comida callejera', 'puesto'],
    any: [/\bstreet\s*food\b/, /\bcomida callejera\b/, /\bpuesto(?:s)?\b/, /\bmercado\b.{0,40}\bcom/],
  },
  {
    topic: 'mercado',
    keywords: ['mercado', 'supermercado'],
    any: [/\bmercado\b/, /\bsupermercado\b/, /\btops\b/, /\b7[\s-]?eleven\b/, /\bbig\s*c\b/],
  },
  {
    topic: 'taller',
    keywords: ['taller', 'experiencia', 'actividad'],
    any: [/\btaller\b/, /\bworkshop\b/, /\bhazte\b/, /\bhacerte\b/, /\bte ense[nñ]/],
  },
  {
    topic: 'yadom',
    keywords: ['yadom', 'inhalador', 'hierbas', 'aromaterapia'],
    any: [/\byadom\b/, /\binhalador\b/],
  },
  {
    topic: 'familia',
    keywords: ['familia', 'visita familiar', 'hermana'],
    // Avoid "hija de la familia" / generic "familia" in business copy.
    any: [
      /\bhermana\b/,
      /\bherman[oa]\b/,
      /\bmis? padres\b/,
      /\bmi madre\b/,
      /\bmi padre\b/,
      /\bfamiliares?\b/,
      /\bvisita familiar\b/,
      /\bvino a verme\b/,
    ],
  },
  {
    topic: 'visado',
    keywords: ['visado', 'visa', 'entrada', 'migración'],
    any: [/\bvisado\b/, /\bvisa\b/, /\btdac\b/, /\binmigraci[oó]n\b/, /\bdtv\b/],
  },
  {
    topic: 'transporte',
    keywords: ['transporte', 'moverse'],
    any: [
      /\btransporte\b/,
      /\btren\b/,
      /\bbus\b/,
      /\bautob[uú]s\b/,
      /\bferry\b/,
      /\bgrab\b/,
      /\bbts\b/,
      /\bmrt\b/,
      /\bmetro\b/,
      /\btaxi\b/,
      /\bavion\b/,
      /\bavión\b/,
    ],
  },
  {
    topic: 'aeropuerto',
    keywords: ['aeropuerto'],
    any: [/\baeropuerto\b/, /\bsuvarnabhumi\b/, /\bdon\s*mueang\b/],
  },
  {
    topic: 'templo',
    keywords: ['templo', 'budismo'],
    any: [/\btemplo\b/, /\bwat\b/, /\bbuda\b/, /\bbudismo\b/],
  },
  {
    topic: 'spa',
    keywords: ['spa', 'masaje', 'bienestar'],
    any: [/\bspa\b/, /\bmasaje\b/, /\bonsen\b/, /\bbienestar\b/],
  },
  {
    topic: 'rooftop',
    keywords: ['rooftop', 'vistas'],
    any: [/\brooftop\b/, /\bazotea\b/],
  },
  {
    topic: 'playa',
    keywords: ['playa', 'isla'],
    any: [/\bplaya\b/, /\bisla\b/, /\bkoh\b/, /\bko\b/],
  },
  {
    topic: 'idioma',
    keywords: ['tailandés', 'palabras', 'idioma'],
    any: [/\bpalabras\b/, /\bidioma\b/, /\btailand[eé]s\b.{0,20}\b(aprender|decir|hablar)/],
  },
  {
    topic: 'trabajo',
    keywords: ['trabajo', 'salarios', 'expat'],
    any: [/\bsalario/, /\btrabajo\b/, /\bexpat\b/, /\bmudarte\b/, /\bvivir en\b/],
  },
  {
    topic: 'año nuevo chino',
    keywords: ['año nuevo chino', 'CNY', 'Yaowarat'],
    any: [/\ba[nñ]o nuevo chino\b/, /\bchinese new year\b/, /\bcny\b/],
  },
  {
    topic: 'Songkran',
    keywords: ['Songkran', 'año nuevo tailandés'],
    any: [/\bsongkran\b/],
  },
  {
    topic: 'hot pot',
    keywords: ['hot pot', 'shu daxia'],
    any: [/\bhot\s*pot\b/, /\bhotpot\b/, /\bshu\s*daxia\b/],
  },
];

const GENERIC_HASHTAGS = new Set([
  'tailandia',
  'thailand',
  'amazingthailand',
  'viajar',
  'viajerosporelmundo',
  'travelasia',
  'expatlife',
  'publi',
  'pov',
]);

function extractHashtags(caption) {
  const tags = String(caption || '').match(/#([\p{L}\p{N}_]+)/gu) ?? [];
  return uniq(
    tags.map((raw) => raw.replace(/^#/, '').replace(/_/g, ' ')).filter((tag) => {
      const key = normalize(tag);
      return key.length >= 3 && !GENERIC_HASHTAGS.has(key.replace(/\s+/g, ''));
    }),
  );
}

function stripFollowNoise(text) {
  return String(text || '')
    .replace(/sígueme[^\n]*/gi, ' ')
    .replace(/comenta[^\n]*/gi, ' ')
    .replace(/guarda este (vídeo|video|post)[^\n]*/gi, ' ')
    .replace(/@[\w.]+/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/[💰🔗📍💬👉✨🇹🇭🍇🍜♨️🧧💾✈️🌍🙌🤤]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstSentence(text, max = 140) {
  const cleaned = stripFollowNoise(text);
  if (!cleaned) return '';
  const match = cleaned.match(/^[^.!?]+[.!?]?/);
  const sentence = (match ? match[0] : cleaned).trim();
  if ([...sentence].length <= max) return sentence;
  return `${[...sentence].slice(0, max - 1).join('').trim()}…`;
}

function detectPlaces(corpus) {
  const places = [];
  for (const rule of PLACE_RULES) {
    if (rule.patterns.some((re) => re.test(corpus))) places.push(rule.label);
  }
  return uniq(places);
}

function detectTopicsAndKeywords(corpus) {
  const topics = [];
  const keywords = [];
  for (const rule of TOPIC_RULES) {
    const requiredOk = !rule.require || rule.require.some((re) => re.test(corpus));
    const anyOk = !rule.any || rule.any.some((re) => re.test(corpus));
    if (requiredOk && anyOk && (rule.require || rule.any)) {
      topics.push(rule.topic);
      keywords.push(...(rule.keywords || []));
    }
  }
  return { topics: uniq(topics), keywords: uniq(keywords) };
}

function buildTitle(reel, topics, places) {
  const preferredPlace =
    places.find((p) =>
      ['Khao Yai', 'Chiang Mai', 'Chiang Rai', 'Phuket', 'Krabi', 'Koh Lanta', 'Ayutthaya'].includes(
        p,
      ),
    ) ||
    places.find((p) => !['Tailandia', 'GranMonte', 'VinCotto'].includes(p)) ||
    places[0] ||
    '';
  const topic = topics[0] || '';
  if (topic && preferredPlace) {
    return `${topic[0].toUpperCase()}${topic.slice(1)} en ${preferredPlace}`;
  }
  if (preferredPlace) return `Planes en ${preferredPlace}`;
  if (topic) return `${topic[0].toUpperCase()}${topic.slice(1)} en Tailandia`;
  return firstSentence(reel.caption || '', 80) || 'Reel de Tailandia';
}

function enrichDeterministic(reel) {
  const caption = String(reel.caption || '');
  const transcript = String(reel.transcript || '');
  const corpus = normalize(`${caption}\n${transcript}`);
  const places = detectPlaces(corpus);
  const { topics, keywords: topicKeywords } = detectTopicsAndKeywords(corpus);
  const hashtags = extractHashtags(caption);

  // Wine safety: never let a bare "vino" verb leak into keywords without wine context.
  const wineOk = topics.includes('vino');
  const keywords = uniq([
    ...topicKeywords.filter((k) => wineOk || !/^vinos?$/i.test(k)),
    ...hashtags,
    ...places.filter((p) => p !== 'Tailandia'),
  ]);

  const summary =
    firstSentence(caption, 160) ||
    firstSentence(transcript, 160) ||
    (places[0] ? `Reel sobre ${places[0]}.` : 'Reel sobre vivir y viajar en Tailandia.');

  const title = buildTitle(reel, topics, places);

  return {
    title,
    topics: topics.length ? topics : uniq(['viajes', ...(places.includes('Bangkok') ? ['Bangkok'] : [])]),
    places: places.length ? places : ['Tailandia'],
    keywords,
    summary,
  };
}

const LLM_SYSTEM = `Eres editor de metadatos temáticos para Reels de un creador español sobre Tailandia/Bangkok.
Devuelve SOLO JSON válido con esta forma exacta:
{"title":"...","topics":["..."],"places":["..."],"keywords":["..."],"summary":"..."}

Reglas:
- Español limpio y específico a lo que el Reel trata de verdad.
- topics: 2–6 temas reales (comida, vino, taller, templo, transporte, visado, spa…).
- places: destinos/locales reales mencionados de forma relevante.
- keywords: términos de búsqueda útiles; NO copies verbos incidentales ni stopwords del caption.
- IMPORTANTE: "vino" en español puede ser verbo (venir) o bebida. Solo incluye vino/viñedo/bodega si el Reel es realmente sobre vino, viñedos o bodegas (p.ej. GranMonte). Si dice "mi hermana vino a…" NO uses "vino".
- summary: una frase temática (máx ~160 caracteres), no un copy de marketing de Instagram.
- title: título corto temático (no el caption completo).`;

async function enrichWithOpenAI(reel) {
  const userContent = [
    `Caption:\n${reel.caption || '(vacío)'}`,
    `Transcript:\n${reel.transcript || '(vacío)'}`,
  ].join('\n\n');

  const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: LLM_SYSTEM },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI ${response.status}: ${body.slice(0, 300)}`);
  }

  const payload = await response.json();
  const text = payload?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned empty content');
  const parsed = JSON.parse(text);
  return {
    title: String(parsed.title || '').trim(),
    topics: uniq(asList(parsed.topics)),
    places: uniq(asList(parsed.places)),
    keywords: uniq(asList(parsed.keywords)),
    summary: String(parsed.summary || '').trim(),
  };
}

function mergeEnrichment(reel, enrichment) {
  const next = { ...reel };
  if (enrichment.title) next.title = enrichment.title;
  if (enrichment.topics?.length) next.topics = enrichment.topics;
  if (enrichment.places?.length) next.places = enrichment.places;
  if (enrichment.keywords?.length) next.keywords = enrichment.keywords;
  if (enrichment.summary) next.summary = enrichment.summary;
  return next;
}

async function enrichOne(reel) {
  if (OPENAI_API_KEY) {
    try {
      return await enrichWithOpenAI(reel);
    } catch (error) {
      console.warn(
        `⚠️  OpenAI enrich failed for ${reel.id}: ${error.message}. Using deterministic fallback.`,
      );
    }
  }
  return enrichDeterministic(reel);
}

async function main() {
  const files = (await readdir(REELS_DIR)).filter((f) => f.endsWith('.json')).sort();
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  console.log(
    OPENAI_API_KEY
      ? `🤖 Enriching reels with OpenAI (${OPENAI_MODEL})…`
      : '🧭 Enriching reels with deterministic fallback (OPENAI_API_KEY not set)…',
  );

  for (const file of files) {
    const path = join(REELS_DIR, file);
    const reel = JSON.parse(await readFile(path, 'utf-8'));
    const id = String(reel.id || file.replace(/\.json$/, ''));
    if (ONLY_ID && ONLY_ID !== id) continue;

    if (!FORCE && hasCuratedMetadata(reel)) {
      skipped += 1;
      continue;
    }

    try {
      const enrichment = await enrichOne(reel);
      if (!enrichment.summary && !enrichment.topics?.length) {
        skipped += 1;
        continue;
      }
      const next = mergeEnrichment(reel, enrichment);
      if (!DRY_RUN) {
        await writeFile(path, `${JSON.stringify(next, null, 2)}\n`, 'utf-8');
      }
      updated += 1;
      if (updated % 25 === 0) console.log(`… ${updated} enriched`);
    } catch (error) {
      failed += 1;
      console.warn(`⚠️  Failed ${id}: ${error.message}`);
    }
  }

  console.log(
    `✅ Enrichment done: updated=${updated} skipped=${skipped} failed=${failed}${DRY_RUN ? ' (dry-run)' : ''}`,
  );
  // Never fail the daily sync when enrichment is optional / partial.
  process.exit(0);
}

main().catch((error) => {
  console.error('❌ enrich-reels failed:', error);
  // Still exit 0 so GitHub Actions sync is not blocked by enrichment.
  process.exit(0);
});
