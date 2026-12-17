import { createOpenAI } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { z } from 'zod';
import { SITE_GUIDES } from '../../agent/catalog.ts';
import { daysFromDuration, labelForInterest } from './constants.ts';
import { plannerEnv } from './env.ts';
import { buildFullItinerary } from './generate.ts';
import { buildRoute, dailyBudgetRange, routeSummaryText } from './routeBuilder.ts';
import type { FullItinerary, TripAnswers } from './types.ts';

const dayBlockSchema = z.object({
  title: z.string(),
  activities: z.array(z.string()).min(1).max(4),
  tip: z.string().optional(),
  mapsQuery: z.string().optional(),
});

const daySchema = z.object({
  day: z.number().int().positive(),
  title: z.string(),
  city: z.string(),
  morning: dayBlockSchema,
  afternoon: dayBlockSchema,
  evening: dayBlockSchema,
  tips: z.array(z.string()).max(4),
  transport: z.string().optional(),
  guideLinks: z
    .array(z.object({ title: z.string(), url: z.string() }))
    .optional(),
});

const itinerarySchema = z.object({
  summary: z.string(),
  days: z.array(daySchema).min(1),
  checklist: z.array(z.string()).min(4).max(12),
});

function guidesContext(): string {
  return SITE_GUIDES.map((g) => `- ${g.title} → ${g.url} (${g.topics.join(', ')})`).join(
    '\n',
  );
}

export async function generateWithAi(
  answers: TripAnswers,
  sessionId?: string,
): Promise<FullItinerary> {
  const apiKey = plannerEnv.openaiApiKey();
  if (!apiKey) {
    return buildFullItinerary(answers, 'deterministic', sessionId);
  }

  const days = daysFromDuration(answers.duration);
  const route = buildRoute(answers);
  const budget = dailyBudgetRange(answers.budget);
  const openai = createOpenAI({
    apiKey,
    baseURL: plannerEnv.openaiBaseUrl(),
  });

  const interestLabels = answers.interests.map(labelForInterest).join(', ') || 'general';

  try {
    const { object } = await generateObject({
      model: openai(plannerEnv.plannerAiModel()),
      schema: itinerarySchema,
      temperature: 0.4,
      prompt: `Eres el planificador de Explora Bangkok (Víctor, español en Bangkok). Genera un itinerario JSON en español de España para ${days} días.

Reglas:
- Tono directo y práctico. Nunca uses «hablamos de» ni «se trata de».
- No inventes precios exactos ni horarios de apertura; usa rangos genéricos si hace falta.
- Ancla actividades en destinos reales de Tailandia y enlaza guías del catálogo cuando encajen (solo URLs listadas).
- Cada día: morning / afternoon / evening con 1–3 actividades concretas.
- Incluye mapsQuery útil para Google Maps en bloques clave.
- Respeta ruta sugerida: ${route.map((r) => `${r.city} ${r.nights}n`).join(' → ')}.
- Compañeros: ${answers.companion}. Presupuesto: ${answers.budget}. Ritmo: ${answers.pace}.
- Mes estimado: ${answers.month || 'sin definir'}.
- Intereses: ${interestLabels}.
- Nota del viajero: ${answers.note || '(ninguna)'}.
- Exactamente ${days} días numerados del 1 al ${days}.

Guías del sitio:
${guidesContext()}
`,
    });

    return {
      days: object.days.slice(0, days).map((d, i) => ({ ...d, day: i + 1 })),
      route,
      dailyBudgetEur: budget,
      summary: object.summary || routeSummaryText(route, answers),
      checklist: object.checklist,
      answers,
      generatedAt: new Date().toISOString(),
      source: 'ai',
      sessionId,
    };
  } catch (err) {
    console.error('[planner] AI generation failed, falling back to deterministic', err);
    return buildFullItinerary(answers, 'deterministic', sessionId);
  }
}
