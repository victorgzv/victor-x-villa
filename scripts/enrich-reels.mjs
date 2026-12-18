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
  {
    label: 'Erawan',
    patterns: [/\berawan\b.{0,20}\b(cascada|waterfall|kanchanaburi|parque)\b/, /\b(cascada|waterfall|kanchanaburi).{0,20}\berawan\b/],
  },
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
    keywords: ['visado', 'visa', 'migración', 'tdac', 'dtv'],
    // Strong visa cues only — never fire on ambiguous "entrada".
    any: [
      /\bvisados?\b/,
      /\bvisa\b/,
      /\btdac\b/,
      /\bdtv\b/,
      /\binmigraci[oó]n\b/,
      /\bpr[oó]rroga\b/,
      /\bsin visado\b/,
      /\bexenci[oó]n de visado\b/,
    ],
  },
  {
    topic: 'transporte',
    keywords: ['transporte', 'moverse', 'cómo ir'],
    // Primary transport subject only — NOT bare BTS/Grab/metro location mentions.
    any: [
      /\btransporte\b/,
      /\bc[oó]mo (?:ir|llegar|mover(?:te|se)?)\b/,
      /\bmover(?:te|se) (?:por|en|con)\b/,
      /\btuk-?tuks?\b/,
      /\bsongthaew\b/,
      /\btren (?:nocturno|japon|japon[eé]s|a )\b/,
      /\bferry\b/,
      /\balquilar (?:moto|coche|coche|bicicleta)\b/,
      /\bpasaje (?:de |en )?(?:avion|avión|bus|tren)\b/,
    ],
  },
  {
    topic: 'aeropuerto',
    keywords: ['aeropuerto'],
    // Airport as the subject (transfers, tips), not just eating there.
    any: [
      /\baeropuerto\b.{0,40}\b(?:llegar|salir|transfer|traslado|como ir|c[oó]mo ir|suvarnabhumi|don mueang)\b/,
      /\b(?:llegar|salir|transfer|traslado|como ir|c[oó]mo ir).{0,40}\baeropuerto\b/,
      /\bsuvarnabhumi\b/,
      /\bdon\s*mueang\b/,
    ],
  },
  {
    topic: 'itinerario',
    keywords: ['itinerario', 'ruta', 'días'],
    any: [
      /\bitinerario\b/,
      /\bruta de\b/,
      /\b\d+\s*d[ií]as\b/,
      /\b\d+\s*semanas?\b/,
      /\bplan(?:es)? de viaje\b/,
    ],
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

const FOOD_TOPICS = new Set(['comida', 'street food', 'hot pot', 'mercado', 'vino']);
const PILL_CATEGORY_TOPICS = new Set(['transporte', 'aeropuerto', 'visado', 'itinerario']);

/**
 * Drop category tags that only appear because of passing mentions when another
 * subject (especially food) is clearly primary.
 */
function refinePrimaryTopics(topics, corpus, caption = '') {
  let next = [...topics];
  const hasFood = next.some((t) => FOOD_TOPICS.has(t));
  const opening = normalize(stripFollowNoise(caption)).slice(0, 160);

  const opensWithVisa = /^(?:.*\b)?(visados?|visas?\b|tdac|dtv)\b/.test(opening);
  const opensWithTransport =
    /^(?:.*\b)?(transporte|tuk-?tuk|tren|ferry|songthaew|c[oó]mo ir|alquilar moto)/.test(
      opening,
    );
  const opensWithFood = /\b(comida|cenar|restaurante|comer|almorzar|desayun|food|street food)\b/.test(
    opening,
  );

  // Food/restaurant Reels must not land in Transporte / aeropuerto pills just
  // because they mention BTS, Grab, "cómo llegar", or package "transporte".
  if (hasFood) {
    next = next.filter((t) => t !== 'transporte' && t !== 'aeropuerto');
    if (next.includes('visado')) {
      if (opensWithFood || !opensWithVisa) {
        // Food hook (e.g. snacks at immigration) or visa only in passing.
        next = next.filter((t) => t !== 'visado');
      } else {
        // Visa-primary Reel that also matched food noise — keep visado, drop food.
        next = next.filter((t) => !FOOD_TOPICS.has(t));
      }
    }
    if (next.includes('itinerario')) {
      // Food Reels that casually say "X días" / "ruta" are not itineraries.
      if (opensWithFood || !/\bitinerario\b|\b\d+\s*d[ií]as\b|\bruta de\b/.test(opening)) {
        next = next.filter((t) => t !== 'itinerario');
      }
    }
  }

  // Tip-list / lifestyle Reels: keep transporte only when it opens the piece.
  const lifestyle = next.some((t) =>
    ['Songkran', 'año nuevo chino', 'trabajo', 'idioma', 'familia', 'spa'].includes(t),
  );
  if (lifestyle && next.includes('transporte') && !opensWithTransport && !hasFood) {
    next = next.filter((t) => t !== 'transporte');
  }

  // Prefer a short primary set: non-pill topics first, then at most one pill category.
  const primary = next.filter((t) => !PILL_CATEGORY_TOPICS.has(t));
  const categories = next.filter((t) => PILL_CATEGORY_TOPICS.has(t));
  if (primary.length >= 1 && categories.length > 1) {
    const preferred =
      categories.find((t) => t === 'visado' && opensWithVisa) ||
      categories.find((t) => t === 'transporte' && opensWithTransport) ||
      categories[0];
    next = uniq([...primary, preferred]);
  }

  // Cap topic noise.
  if (next.length > 4) {
    const preferredOrder = [
      'vino',
      'comida',
      'street food',
      'hot pot',
      'yadom',
      'taller',
      'visado',
      'transporte',
      'itinerario',
      'templo',
      'spa',
      'mercado',
      'playa',
      'familia',
      'aeropuerto',
      'idioma',
      'trabajo',
      'rooftop',
      'año nuevo chino',
      'Songkran',
    ];
    next = preferredOrder.filter((t) => next.includes(t)).slice(0, 4);
  }

  return next;
}

const TITLE_TOPIC_PRIORITY = [
  'vino',
  'yadom',
  'hot pot',
  'comida',
  'street food',
  'taller',
  'visado',
  'transporte',
  'itinerario',
  'templo',
  'spa',
  'mercado',
  'playa',
  'familia',
  'rooftop',
  'aeropuerto',
  'idioma',
  'trabajo',
];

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
  const topic = TITLE_TOPIC_PRIORITY.find((t) => topics.includes(t)) || topics[0] || '';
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
  const detected = detectTopicsAndKeywords(corpus);
  const topics = refinePrimaryTopics(detected.topics, corpus, caption);
  const topicKeywords = detected.keywords.filter((keyword) => {
    // If we dropped a category topic, also drop its dedicated keywords.
    if (!topics.includes('transporte') && /^(transporte|moverse|cómo ir)$/i.test(keyword)) {
      return false;
    }
    if (!topics.includes('visado') && /^(visado|visa|migración|tdac|dtv)$/i.test(keyword)) {
      return false;
    }
    if (!topics.includes('aeropuerto') && /^aeropuerto$/i.test(keyword)) {
      return false;
    }
    if (!topics.includes('itinerario') && /^(itinerario|ruta|días)$/i.test(keyword)) {
      return false;
    }
    return true;
  });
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
- Español limpio y específico a lo que el Reel trata de verdad (tema PRINCIPAL).
- topics: 1–4 temas PRIMARIOS únicamente. No etiquetes menciones de paso.
- places: destinos/locales donde ocurre el Reel de forma relevante.
- keywords: términos de búsqueda útiles; NO copies verbos incidentales ni stopwords del caption.
- IMPORTANTE categoría Transporte: solo si el Reel ENSEÑA o trata transporte (cómo ir, tuk-tuk, tren, ferry, alquilar moto…). Un restaurante que diga "cerca del BTS/MRT/Grab" NO es transporte.
- IMPORTANTE categoría Visados: solo si el Reel trata visados/visa/TDAC/DTV/inmigración. "La entrada no incluye…" o una mención de paso NO cuenta.
- IMPORTANTE: "vino" en español puede ser verbo (venir) o bebida. Solo incluye vino/viñedo/bodega si el Reel es realmente sobre vino, viñedos o bodegas (p.ej. GranMonte). Si dice "mi hermana vino a…" NO uses "vino".
- Si el Reel es de comida/restaurante, topics debe centrarse en comida/gastronomía — no añadas transporte/visado por menciones laterales.
- summary: una frase temática (máx ~160 caracteres), no un copy de marketing de Instagram.
- title: título corto temático según el tema principal (no el caption completo).`;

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
