import { createOpenAI } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { z } from 'zod';
import {
  daysFromDuration,
  labelForInterest,
  labelForStay,
} from './constants.ts';
import { plannerEnv } from './env.ts';
import {
  bufferNoteFor,
  buildFullItinerary,
  buildRoute,
  dailyBudgetRange,
  dailyBudgetThbRange,
  routeSummaryText,
  stayRecommendationFor,
  tripTitleFor,
} from './generate.ts';
import {
  chunksToRelatedSources,
  formatChunksForPrompt,
  retrieveForAnswers,
} from './rag.ts';
import { isLivePillarUrl } from './pillars.ts';
import { resolveReturnCity } from './thailandPlan.ts';
import type { FullItinerary, TripAnswers } from './types.ts';

const dayBlockSchema = z.object({
  title: z.string(),
  activities: z.array(z.string()).min(1).max(4),
  tip: z.string().optional(),
  mapsQuery: z.string().optional(),
  durationMins: z.number().optional(),
  howToGetThere: z.string().optional(),
  localTip: z.string().optional(),
  avoid: z.string().optional(),
  food: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  slot: z.enum(['morning', 'midday', 'afternoon', 'evening']).optional(),
});

const daySchema = z.object({
  day: z.number().int().positive(),
  title: z.string(),
  zones: z.array(z.string()).min(1).max(4),
  city: z.string(),
  morning: dayBlockSchema,
  midday: dayBlockSchema.optional(),
  afternoon: dayBlockSchema,
  evening: dayBlockSchema,
  tips: z.array(z.string()).max(4),
  transport: z.string().optional(),
  planB: z.string().optional(),
  guideLinks: z
    .array(z.object({ title: z.string(), url: z.string() }))
    .optional(),
});

const itinerarySchema = z.object({
  summary: z.string(),
  days: z.array(daySchema).min(1),
  checklist: z.array(z.string()).min(4).max(12),
});

export async function generateWithAi(
  answers: TripAnswers,
  sessionId?: string,
): Promise<FullItinerary> {
  const apiKey = plannerEnv.openaiApiKey();
  if (!apiKey) return buildFullItinerary(answers, 'deterministic', sessionId);

  const days = daysFromDuration(answers.mode, answers.duration);
  const route = buildRoute(answers);
  const budget = dailyBudgetRange(answers);
  const budgetThb = dailyBudgetThbRange(answers);
  const retrieved = await retrieveForAnswers(answers, { limit: 16 });
  const relatedSources = chunksToRelatedSources(retrieved).filter((s) => {
    if (s.type === 'reel') return Boolean(s.url);
    return isLivePillarUrl(s.url);
  });
  const ragBlock = formatChunksForPrompt(retrieved);

  const openai = createOpenAI({
    apiKey,
    baseURL: plannerEnv.openaiBaseUrl(),
  });
  const interestLabels =
    answers.interests.map((i) => labelForInterest(answers.mode, i)).join(', ') ||
    'general';

  const modeRules =
    answers.mode === 'bangkok'
      ? `MODO SOLO BANGKOK:
- NO planifiques Chiang Mai, Phuket, Krabi ni islas.
- Única excepción fuera: 1 día Ayutthaya/Maeklong SOLO si el viajero marcó excursión.
- Agrupa cada día por zonas cercanas (Rattanakosin+río, Chinatown/Song Wat, Silom/Lumpini, Sukhumvit/Thonglor, Chatuchak/Ari).
- Calor: templos outdoor por la mañana; A/C (mall/café/masaje) a mediodía; río/rooftops/night markets al atardecer.
- Alojamiento de referencia: ${labelForStay(answers.stayArea)}.
- Experiencia: ${answers.experience === 'first' ? 'primera vez' : 'ya conoce Tailandia'}.
- Estructura: ${route.map((r) => `Día ${r.day}: ${r.title} [${(r.zones || []).join(', ')}]`).join(' | ')}`
      : `MODO RUTA TAILANDIA:
- Respeta EXACTAMENTE la ruta: ${route.map((r) => `${r.city} ${r.nights}n${r.isReturnBuffer ? ' [buffer vuelta]' : ''}`).join(' → ')}.
- Vuelo de vuelta desde: ${resolveReturnCity(answers)} (returnFrom=${answers.returnFrom}).
- REGLA: ≥ ~24 h en la ciudad de salida antes del vuelo internacional.
- Incluye tramos realistas (vuelo/tren nocturno/ferry) en howToGetThere del primer bloque del día de traslado.
- ${bufferNoteFor(answers, route)}`;

  try {
    const { object } = await generateObject({
      model: openai(plannerEnv.plannerAiModel()),
      schema: itinerarySchema,
      temperature: 0.4,
      prompt: `Eres el planificador de Explora Bangkok. Genera un itinerario JSON en español de España para ${days} días.

Reglas:
- Tono directo. Nunca uses «hablamos de» ni «se trata de».
- No inventes precios exactos, visados, leyes ni horarios de apertura como hechos cerrados. Presupuestos solo orientativos.
- Cada día: zones[], morning (+ midday opcional) / afternoon / evening.
- Cada bloque: mapsQuery, durationMins, howToGetThere (desde la parada anterior: línea BTS/MRT/estación, muelle, Grab o intercity), localTip, avoid, food si encaja, lat/lng reales en Tailandia cuando los sepas.
- Cada día: planB (lluvia o calor extremo).
- Prioriza lugares, tips y enlaces del CONTEXTO EXPLORA BANGKOK (18 guías pilar + Reels). Es la fuente de verdad.
- En guideLinks usa SOLO URLs del contexto que sean guías pilar /guias/tailandia/... o permalinks de Reels. Nunca inventes slugs viejos.
- Compañeros: ${answers.companion}. Presupuesto: ${answers.budget} (~${budget.min}–${budget.max} € / ~${budgetThb.min}–${budgetThb.max} THB orientativo). Ritmo: ${answers.pace}.
- Mes: ${answers.month}. Prioridades: ${interestLabels}. Nota: ${answers.note || '(ninguna)'}.
- Exactamente ${days} días.

${modeRules}

## CONTEXTO EXPLORA BANGKOK (recuperado automáticamente de guías + Reels)
${ragBlock || '(sin chunks; usa conocimiento general prudente de Bangkok/Tailandia)'}
`,
    });

    return {
      days: object.days.slice(0, days).map((d, i) => ({
        ...d,
        day: i + 1,
        city: d.city || d.zones.join(' · '),
        zones: d.zones?.length ? d.zones : [d.city || 'Bangkok'],
        guideLinks: (d.guideLinks || []).filter((g) => isLivePillarUrl(g.url) || g.url.includes('instagram.com')),
      })),
      route,
      tripTitle: tripTitleFor(answers, route),
      dailyBudgetEur: budget,
      dailyBudgetThb: budgetThb,
      stayRecommendation: stayRecommendationFor(answers),
      summary: object.summary || routeSummaryText(answers, route),
      checklist: object.checklist,
      answers,
      generatedAt: new Date().toISOString(),
      source: 'ai',
      sessionId,
      relatedSources,
    };
  } catch (err) {
    console.error('[planner] AI generation failed, falling back', err);
    return buildFullItinerary(answers, 'deterministic', sessionId);
  }
}
