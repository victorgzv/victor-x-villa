import { useEffect, useMemo, useState, useTransition, type ReactNode } from 'react';
import { plannerAffiliates } from '../../lib/planner/affiliates.ts';
import {
  BANGKOK_EMERGENCY_PHONES,
  BUDGET_OPTIONS,
  COMPANION_OPTIONS,
  MODE_OPTIONS,
  MONTH_OPTIONS,
  NOTE_MAX_CHARS,
  PACE_OPTIONS,
  RETURN_CITY_MAX_CHARS,
  RETURN_OPTIONS,
  STAY_OPTIONS,
  EXPERIENCE_OPTIONS,
  HERO_HIGHLIGHTS,
  VALUE_INCLUDES,
  defaultAnswers,
  durationOptionsFor,
  interestOptionsFor,
  mapsSearchUrl,
  stepsFor,
} from '../../lib/planner/constants.ts';
import { mapPlacesFromItinerary } from '../../lib/planner/places.ts';
import GuideMap from '../guide/GuideMap.tsx';
import {
  buildPreviewBlueprint,
  formatRouteStrip,
} from '../../lib/planner/generate.ts';
import {
  loadAnswers,
  loadChecklist,
  loadItinerary,
  saveAnswers,
  saveChecklist,
  saveItinerary,
} from '../../lib/planner/storage.ts';
import type {
  FullItinerary,
  Interest,
  ItineraryDay,
  PlannerMode,
  PlannerStatus,
  TripAnswers,
  TripBlueprint,
} from '../../lib/planner/types.ts';
import './planner.css';

type Phase = 'quiz' | 'preview' | 'unlocking' | 'itinerary' | 'error';

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`pl-chip${selected ? ' is-on' : ''}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Progress({ step, total }: { step: number; total: number }) {
  const pct = Math.round(((step + 1) / total) * 100);
  return (
    <div className="pl-progress" aria-label={`Paso ${step + 1} de ${total}`}>
      <div className="pl-progress__track">
        <div className="pl-progress__bar" style={{ width: `${pct}%` }} />
      </div>
      <span className="pl-progress__label">
        Paso {step + 1} / {total}
      </span>
    </div>
  );
}

function DayBlocks({ day }: { day: ItineraryDay }) {
  const slots = [
    { key: 'morning', label: 'Mañana', block: day.morning },
    { key: 'midday', label: 'Mediodía', block: day.midday },
    { key: 'afternoon', label: 'Tarde', block: day.afternoon },
    { key: 'evening', label: 'Noche', block: day.evening },
  ].filter((s) => Boolean(s.block)) as Array<{
    key: string;
    label: string;
    block: NonNullable<ItineraryDay['morning']>;
  }>;
  return (
    <div className="pl-slots">
      {slots.map(({ key, label, block }) => (
        <article key={key} className="pl-slot">
          <header className="pl-slot__head">
            <span className="pl-slot__label">{label}</span>
            <h4 className="pl-slot__title">{block.title}</h4>
            {block.durationMins ? (
              <span className="pl-slot__dur">~{block.durationMins} min</span>
            ) : null}
          </header>
          <ul className="pl-slot__list">
            {block.activities.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          {block.howToGetThere ? (
            <p className="pl-slot__meta">
              <strong>Cómo llegar:</strong> {block.howToGetThere}
            </p>
          ) : null}
          {block.localTip || block.tip ? (
            <p className="pl-slot__tip">{block.localTip || block.tip}</p>
          ) : null}
          {block.avoid ? (
            <p className="pl-slot__avoid">
              <strong>Evita:</strong> {block.avoid}
            </p>
          ) : null}
          {block.food ? (
            <p className="pl-slot__meta">
              <strong>Comer:</strong> {block.food}
            </p>
          ) : null}
          {block.mapsQuery ? (
            <a
              className="pl-maps"
              href={mapsSearchUrl(block.mapsQuery)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir en Google Maps →
            </a>
          ) : null}
        </article>
      ))}
      {day.planB ? (
        <p className="pl-planb">
          <strong>Plan B (lluvia/calor):</strong> {day.planB}
        </p>
      ) : null}
    </div>
  );
}

function ValueIncludes() {
  return (
    <section className="pl-value" aria-labelledby="pl-value-title">
      <h3 id="pl-value-title">Qué incluye tu guía interactiva</h3>
      <p className="pl-muted">
        Todo lo que necesitas para tu viaje: rutas, planes, mapas y teléfonos útiles.
      </p>
      <ul>
        {VALUE_INCLUDES.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function Emergencies() {
  return (
    <section className="pl-emergencies">
      <h3>Teléfonos útiles y emergencias en Bangkok</h3>
      <ul>
        {BANGKOK_EMERGENCY_PHONES.map((p) => (
          <li key={p.number}>
            <strong>{p.label}</strong>{' '}
            <a href={`tel:${p.number.replace(/\D/g, '')}`}>{p.number}</a>
            {p.note ? <span className="pl-muted"> — {p.note}</span> : null}
          </li>
        ))}
      </ul>
      <p className="pl-muted">
        Ten a mano también el teléfono de tu embajada y el de tu seguro de viaje.
      </p>
    </section>
  );
}

export default function PlannerApp() {
  const [phase, setPhase] = useState<Phase>('quiz');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<TripAnswers>(() => defaultAnswers('bangkok'));
  const [blueprint, setBlueprint] = useState<TripBlueprint | null>(null);
  const [itinerary, setItinerary] = useState<FullItinerary | null>(null);
  const [status, setStatus] = useState<PlannerStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState(0);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [, startTransition] = useTransition();
  const affiliates = useMemo(() => plannerAffiliates(), []);

  const steps = stepsFor(answers.mode);
  const durationOpts = durationOptionsFor(answers.mode);
  const interestOpts = interestOptionsFor(answers.mode);
  const checklistKey = itinerary?.sessionId || 'planner-local';

  useEffect(() => {
    if (!itinerary) return;
    setChecklist(loadChecklist(checklistKey));
  }, [checklistKey, itinerary?.sessionId]);

  useEffect(() => {
    if (!itinerary) return;
    saveChecklist(checklistKey, checklist);
  }, [checklist, checklistKey, itinerary]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/planner/status');
        if (res.ok && !cancelled) setStatus((await res.json()) as PlannerStatus);
      } catch {
        if (!cancelled) {
          setStatus({
            stripeConfigured: false,
            openaiConfigured: false,
            previewMode: true,
            model: 'gpt-4o-mini',
          });
        }
      }

      const saved = loadAnswers();
      if (saved && !cancelled) setAnswers(saved);

      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get('session_id');
      if (params.get('cancelled') && saved) {
        startTransition(() => {
          setBlueprint(buildPreviewBlueprint(saved));
          setPhase('preview');
        });
        return;
      }
      if (sessionId) {
        const cached = loadItinerary(sessionId);
        if (cached) {
          if (!cancelled) {
            setItinerary(cached);
            setAnswers(cached.answers);
            setPhase('itinerary');
          }
          return;
        }
        if (!cancelled) {
          setPhase('unlocking');
          await unlockWithSession(sessionId, saved || defaultAnswers('bangkok'));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateAnswers(patch: Partial<TripAnswers>) {
    setAnswers((prev) => {
      const next = { ...prev, ...patch };
      saveAnswers(next);
      return next;
    });
  }

  function setMode(mode: PlannerMode) {
    const next = {
      ...defaultAnswers(mode),
      month: answers.month,
      companion: answers.companion,
      budget: answers.budget,
      pace: answers.pace,
      note: answers.note,
    };
    setAnswers(next);
    saveAnswers(next);
    setStep(0);
    setBlueprint(null);
    setPhase('quiz');
  }

  function toggleInterest(id: Interest) {
    setAnswers((prev) => {
      const has = prev.interests.includes(id);
      const interests = has
        ? prev.interests.filter((x) => x !== id)
        : [...prev.interests, id];
      const next = { ...prev, interests };
      saveAnswers(next);
      return next;
    });
  }

  function goNext() {
    if (step < steps.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    setBlueprint(buildPreviewBlueprint(answers));
    setPhase('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    if (phase === 'preview') {
      setPhase('quiz');
      setStep(steps.length - 1);
      return;
    }
    if (step > 0) setStep((s) => s - 1);
  }

  function ensureAuthOrRedirect(): boolean {
    if (status?.authenticated && status.user) return true;
    const next = encodeURIComponent(
      `${window.location.pathname}${window.location.search || ''}` ||
        '/planificador/',
    );
    window.location.href = `/cuenta/entrar/?next=${next}`;
    return false;
  }

  async function startCheckout() {
    if (!ensureAuthOrRedirect()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/planner/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, successPath: '/planificador/' }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'AUTH_REQUIRED') {
          ensureAuthOrRedirect();
          return;
        }
        if (data.code === 'STRIPE_NOT_CONFIGURED') {
          setStatus((s) =>
            s
              ? { ...s, stripeConfigured: false, previewMode: true }
              : {
                  stripeConfigured: false,
                  openaiConfigured: false,
                  previewMode: true,
                  model: 'gpt-4o-mini',
                },
          );
          return;
        }
        throw new Error(data.error || 'No se pudo iniciar el pago.');
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      throw new Error('Falta URL de Stripe.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de pago.');
    } finally {
      setBusy(false);
    }
  }

  async function unlockWithSession(
    sessionId: string,
    trip: TripAnswers,
    preview = false,
  ) {
    setBusy(true);
    setError(null);
    setPhase('unlocking');
    try {
      const res = await fetch('/api/planner/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, answers: trip, preview }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'AUTH_REQUIRED') {
          ensureAuthOrRedirect();
          return;
        }
        throw new Error(data.error || 'No se pudo desbloquear.');
      }
      const full = data.itinerary as FullItinerary;
      const sid = data.sessionId || sessionId;
      saveItinerary(sid, full);
      setItinerary(full);

      // Prefer email preview (shows clickable one-time magic link) in preview mode.
      if (data.emailPreviewId && (data.emailPreviewMode || preview)) {
        window.location.href = `/cuenta/emails/?id=${encodeURIComponent(data.emailPreviewId)}`;
        return;
      }
      if (data.guideUrl) {
        window.location.href = data.guideUrl;
        return;
      }

      setPhase('itinerary');
      setActiveDay(0);
      const url = new URL(window.location.href);
      url.searchParams.set('session_id', sid);
      window.history.replaceState({}, '', url.toString());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al generar.');
      setPhase('error');
    } finally {
      setBusy(false);
    }
  }

  const stepMeta = steps[step];
  const stepId = stepMeta.id;
  const canContinue =
    stepId === 'duration'
      ? Boolean(answers.duration)
      : stepId === 'companion'
        ? Boolean(answers.companion)
        : stepId === 'style'
          ? Boolean(answers.budget && answers.pace)
          : stepId === 'stay'
            ? Boolean(answers.stayArea)
            : stepId === 'interests'
              ? answers.interests.length > 0
              : stepId === 'return'
                ? answers.returnFrom === 'bangkok' ||
                  answers.returnCity.trim().length > 0
                : true;

  return (
    <div className="pl-app" data-pagefind-ignore>
      <header className="pl-hero">
        <p className="pl-eyebrow">Explora Bangkok · 5 € pago único</p>
        <h1 className="pl-title">
          Tu itinerario interactivo por Bangkok o Tailandia en 60 segundos
        </h1>
        <p className="pl-lead">
          {phase === 'itinerary'
            ? 'Tu plan día a día, mapa, tips locales, teléfonos útiles y checklist.'
            : phase === 'preview'
              ? 'Blueprint a medida, Día 1 completo y mapa de tu viaje. El resto se desbloquea por 5 €.'
              : 'Responde con chips, mira el Día 1 gratis y desbloquea la guía interactiva por 5 € (sin suscripción).'}
        </p>
        {phase === 'quiz' ? (
          <ul className="pl-hero-highlights" aria-label="Qué incluye">
            {HERO_HIGHLIGHTS.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        ) : null}
        {status?.previewMode ? (
          <span className="pl-badge pl-badge--preview">
            Modo vista previa (sin cobro real)
          </span>
        ) : null}
      </header>

      {phase === 'quiz' || phase === 'preview' ? (
        <div className="pl-mode" role="tablist" aria-label="Tipo de planificador">
          {MODE_OPTIONS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={answers.mode === m.id}
              className={`pl-mode__btn${answers.mode === m.id ? ' is-on' : ''}`}
              onClick={() => setMode(m.id)}
              disabled={phase === 'preview' && answers.mode === m.id ? false : busy}
            >
              <strong>{m.label}</strong>
              <span>{m.blurb}</span>
            </button>
          ))}
        </div>
      ) : null}

      {phase === 'quiz' ? (
        <section className="pl-panel" aria-labelledby="pl-step-title">
          <Progress step={step} total={steps.length} />
          <h2 id="pl-step-title" className="pl-step-title">
            {stepMeta.title}
          </h2>
          <p className="pl-step-hint">{stepMeta.hint}</p>

          {stepId === 'duration' ? (
            <div className="pl-block">
              <div className="pl-chips">
                {durationOpts.map((o) => (
                  <Chip
                    key={o.id}
                    selected={answers.duration === o.id}
                    onClick={() => updateAnswers({ duration: o.id })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
              <label className="pl-label" htmlFor="pl-month">
                Mes estimado
              </label>
              <select
                id="pl-month"
                className="pl-select"
                value={answers.month}
                onChange={(e) => updateAnswers({ month: e.target.value })}
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {stepId === 'companion' ? (
            <div className="pl-chips">
              {COMPANION_OPTIONS.map((o) => (
                <Chip
                  key={o.id}
                  selected={answers.companion === o.id}
                  onClick={() => updateAnswers({ companion: o.id })}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          ) : null}

          {stepId === 'style' ? (
            <div className="pl-block">
              <p className="pl-sublabel">Presupuesto</p>
              <div className="pl-chips">
                {BUDGET_OPTIONS.map((o) => (
                  <Chip
                    key={o.id}
                    selected={answers.budget === o.id}
                    onClick={() => updateAnswers({ budget: o.id })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
              <p className="pl-sublabel">Ritmo</p>
              <div className="pl-chips">
                {PACE_OPTIONS.map((o) => (
                  <Chip
                    key={o.id}
                    selected={answers.pace === o.id}
                    onClick={() => updateAnswers({ pace: o.id })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
              <p className="pl-sublabel">Experiencia</p>
              <div className="pl-chips">
                {EXPERIENCE_OPTIONS.map((o) => (
                  <Chip
                    key={o.id}
                    selected={answers.experience === o.id}
                    onClick={() => updateAnswers({ experience: o.id })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
          ) : null}

          {stepId === 'stay' ? (
            <div className="pl-chips">
              {STAY_OPTIONS.map((o) => (
                <Chip
                  key={o.id}
                  selected={answers.stayArea === o.id}
                  onClick={() => updateAnswers({ stayArea: o.id })}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          ) : null}

          {stepId === 'interests' ? (
            <div className="pl-chips">
              {interestOpts.map((o) => (
                <Chip
                  key={o.id}
                  selected={answers.interests.includes(o.id)}
                  onClick={() => toggleInterest(o.id)}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          ) : null}

          {stepId === 'return' ? (
            <div className="pl-block">
              <div className="pl-chips">
                {RETURN_OPTIONS.map((o) => (
                  <Chip
                    key={o.id}
                    selected={answers.returnFrom === o.id}
                    onClick={() =>
                      updateAnswers({
                        returnFrom: o.id,
                        returnCity: o.id === 'bangkok' ? '' : answers.returnCity,
                      })
                    }
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
              {answers.returnFrom === 'other' ? (
                <>
                  <label className="pl-label" htmlFor="pl-return-city">
                    Ciudad o aeropuerto de salida
                  </label>
                  <input
                    id="pl-return-city"
                    className="pl-select"
                    type="text"
                    maxLength={RETURN_CITY_MAX_CHARS}
                    placeholder="Ej. Phuket (HKT), Chiang Mai, Singapur…"
                    value={answers.returnCity}
                    onChange={(e) => updateAnswers({ returnCity: e.target.value })}
                  />
                </>
              ) : (
                <p className="pl-muted">
                  Volvemos a Bangkok al final para dejarte ~24 h de margen antes del
                  vuelo (BKK/DMK).
                </p>
              )}
            </div>
          ) : null}

          {stepId === 'note' ? (
            <div className="pl-block">
              <label className="pl-label" htmlFor="pl-note">
                Nota opcional (máx. {NOTE_MAX_CHARS})
              </label>
              <textarea
                id="pl-note"
                className="pl-textarea"
                maxLength={NOTE_MAX_CHARS}
                rows={3}
                placeholder={
                  answers.mode === 'bangkok'
                    ? 'Ej. Primera vez en Bangkok · Llego de noche · Vegetariano…'
                    : 'Ej. Llego a Don Mueang · Quiero evitar Patong…'
                }
                value={answers.note}
                onChange={(e) => updateAnswers({ note: e.target.value })}
              />
              <p className="pl-muted">
                {answers.note.length}/{NOTE_MAX_CHARS}
              </p>
            </div>
          ) : null}

          <div className="pl-nav">
            <button type="button" className="btn" onClick={goBack} disabled={step === 0}>
              Atrás
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={goNext}
              disabled={!canContinue}
            >
              {step === steps.length - 1 ? 'Ver mi preview →' : 'Siguiente →'}
            </button>
          </div>
        </section>
      ) : null}

      {phase === 'preview' && blueprint ? (
        <section className="pl-panel pl-preview">
          <button type="button" className="pl-text-btn" onClick={goBack}>
            ← Editar respuestas
          </button>
          <h2 className="pl-step-title">{blueprint.tripTitle}</h2>
          <p className="pl-step-hint">{blueprint.summary}</p>

          <section className="pl-route-board" aria-label="Ruta completa">
            <h3 className="pl-route-board__title">
              {answers.mode === 'bangkok' ? 'Tu ruta por Bangkok' : 'Tu ruta completa'}
            </h3>
            <p className="pl-route-board__strip">
              {formatRouteStrip(answers, blueprint.route)}
            </p>
            <div className="pl-route pl-route--rich">
              {blueprint.route.map((r, idx) => (
                <div
                  key={`${r.city}-${idx}-${r.isReturnBuffer ? 'buf' : 'stop'}-${r.day ?? idx}`}
                  className={`pl-route__stop${r.isReturnBuffer ? ' is-buffer' : ''}`}
                >
                  <div className="pl-route__stop-top">
                    <strong>
                      {answers.mode === 'bangkok' && r.day
                        ? `Día ${r.day}`
                        : r.city}
                    </strong>
                    <span>
                      {answers.mode === 'thailand'
                        ? `${r.nights} ${r.nights === 1 ? 'noche' : 'noches'}${r.isReturnBuffer ? ' · vuelta' : ''}`
                        : (r.zones || []).join(' · ') || r.city}
                    </span>
                  </div>
                  {answers.mode === 'bangkok' && r.title ? (
                    <p className="pl-route__title">{r.title}</p>
                  ) : null}
                  {r.highlight ? <p className="pl-route__why">{r.highlight}</p> : null}
                </div>
              ))}
            </div>
            <p className="pl-buffer-note">{blueprint.bufferNote}</p>
          </section>

          <section className="pl-stay-budget">
            <h3>Dónde alojarte y presupuesto</h3>
            <p>
              <strong>{blueprint.stayRecommendation.zones.join(' · ')}</strong> —{' '}
              {blueprint.stayRecommendation.blurb}{' '}
              <a href={blueprint.stayRecommendation.guideUrl}>Ver guía de barrios →</a>
            </p>
            <p className="pl-budget">
              Presupuesto diario orientativo / persona:{' '}
              <strong>
                {blueprint.dailyBudgetEur.min}–{blueprint.dailyBudgetEur.max} €
              </strong>{' '}
              ·{' '}
              <strong>
                {blueprint.dailyBudgetThb.min.toLocaleString('es-ES')}–
                {blueprint.dailyBudgetThb.max.toLocaleString('es-ES')} THB
              </strong>{' '}
              (comida, transporte local, entradas; alojamiento aparte según barrio).
            </p>
          </section>

          <section className="pl-map-preview" aria-label="Mapa preview">
            <h3>Huella geográfica de tu viaje</h3>
            <GuideMap
              places={mapPlacesFromItinerary({
                days: [blueprint.day1],
                route: blueprint.route,
                tripTitle: blueprint.tripTitle,
                dailyBudgetEur: blueprint.dailyBudgetEur,
                dailyBudgetThb: blueprint.dailyBudgetThb,
                stayRecommendation: blueprint.stayRecommendation,
                summary: blueprint.summary,
                checklist: [],
                answers,
                generatedAt: new Date().toISOString(),
                source: 'preview',
              })}
              activeDay={blueprint.day1.day}
            />
          </section>

          <article className="pl-day pl-day--free">
            <header className="pl-day__head">
              <span className="pl-badge">Día 1 · 100% abierto</span>
              <h3>
                Día {blueprint.day1.day}: {blueprint.day1.title}
              </h3>
              <div className="pl-zones">
                {blueprint.day1.zones.map((z) => (
                  <span key={z} className="pl-zone">
                    {z}
                  </span>
                ))}
              </div>
            </header>
            <DayBlocks day={blueprint.day1} />
            {blueprint.day1.tips.length ? (
              <ul className="pl-tips">
                {blueprint.day1.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : null}
          </article>

          <div className="pl-locked">
            <h3 className="pl-locked__title">
              Días 2–{blueprint.days} · títulos visibles · detalle con 5 €
            </h3>
            <ul className="pl-locked__list">
              {blueprint.lockedDays.map((d) => (
                <li key={d.day} className="pl-locked__item">
                  <div className="pl-locked__meta">
                    <span className="pl-locked__day">Día {d.day}</span>
                    <div className="pl-zones">
                      {(d.zones?.length ? d.zones : [d.city]).map((z) => (
                        <span key={z} className="pl-zone">
                          {z}
                        </span>
                      ))}
                    </div>
                    <strong className="pl-locked__name">{d.title}</strong>
                  </div>
                  <div className="pl-locked__tease" aria-hidden="true">
                    <span>
                      {d.stopCount} bloques · transporte · tips · mapas
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <ValueIncludes />

          <aside className="pl-paywall">
            <h3>
              Desbloquea tu guía interactiva de {blueprint.days} días · 5 € pago único
            </h3>
            <p>
              Acceso inmediato + permanente en Mis guías, email con enlace mágico, mapa
              interactivo y PDF. Creado en Bangkok por Explora Bangkok. Sin suscripción.
            </p>
            {error ? <p className="pl-error">{error}</p> : null}
            {!status?.authenticated ? (
              <p className="pl-muted">
                Crea cuenta o inicia sesión (email o Google) antes de pagar.{' '}
                <a href={`/cuenta/entrar/?next=${encodeURIComponent('/planificador/')}`}>
                  Entrar
                </a>
                {' · '}
                <a href={`/cuenta/registro/?next=${encodeURIComponent('/planificador/')}`}>
                  Registrarme
                </a>
              </p>
            ) : (
              <p className="pl-muted">
                Conectado como <strong>{status.user?.email}</strong>. La guía quedará
                en{' '}
                <a href="/cuenta/">Mis guías</a>.
              </p>
            )}
            <div className="pl-paywall__actions">
              {status?.stripeConfigured ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={startCheckout}
                >
                  {busy ? 'Redirigiendo…' : 'Pagar 5 € con Stripe →'}
                </button>
              ) : null}
              {!status || status.previewMode || !status.stripeConfigured ? (
                <button
                  type="button"
                  className="btn pl-btn-preview"
                  disabled={busy}
                  onClick={() =>
                    unlockWithSession(`preview_${crypto.randomUUID()}`, answers, true)
                  }
                >
                  {busy ? 'Generando…' : 'Modo vista previa (sin cobro real) →'}
                </button>
              ) : null}
            </div>
          </aside>
        </section>
      ) : null}

      {phase === 'unlocking' ? (
        <section className="pl-panel pl-loading" aria-live="polite">
          <div className="pl-spinner" aria-hidden="true" />
          <h2 className="pl-step-title">Preparando tu itinerario…</h2>
          <p className="pl-step-hint">Una sola generación. Un momento.</p>
        </section>
      ) : null}

      {phase === 'error' ? (
        <section className="pl-panel">
          <h2 className="pl-step-title">No se pudo abrir el itinerario</h2>
          <p className="pl-error">{error}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setPhase('preview');
              if (!blueprint) setBlueprint(buildPreviewBlueprint(answers));
            }}
          >
            Volver al preview
          </button>
        </section>
      ) : null}

      {phase === 'itinerary' && itinerary ? (
        <section className="pl-panel pl-itin">
          <div className="pl-itin__toolbar print-hide">
            <button type="button" className="btn" onClick={() => window.print()}>
              Imprimir / Guardar PDF
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                });
              }}
            >
              {copied ? 'Enlace copiado' : 'Copiar enlace'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setPhase('quiz');
                setStep(0);
                setItinerary(null);
              }}
            >
              Nuevo plan
            </button>
          </div>

          {itinerary.source === 'preview' || status?.previewMode ? (
            <span className="pl-badge pl-badge--preview print-hide">
              Modo vista previa (sin cobro real)
            </span>
          ) : null}

          <h2 className="pl-step-title">
            Tu itinerario de {itinerary.days.length} días
          </h2>
          <p className="pl-step-hint">{itinerary.summary}</p>

          <div className="pl-route pl-route--rich">
            {itinerary.route.map((r, idx) => (
              <div
                key={`it-${r.city}-${idx}`}
                className={`pl-route__stop${r.isReturnBuffer ? ' is-buffer' : ''}`}
              >
                <div className="pl-route__stop-top">
                  <strong>{r.title || r.city}</strong>
                  <span>
                    {itinerary.answers.mode === 'thailand'
                      ? `${r.nights} ${r.nights === 1 ? 'noche' : 'noches'}${r.isReturnBuffer ? ' · vuelta' : ''}`
                      : (r.zones || []).join(' · ')}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <p className="pl-budget">
            Presupuesto diario estimado:{' '}
            <strong>
              {itinerary.dailyBudgetEur.min}–{itinerary.dailyBudgetEur.max} €
            </strong>{' '}
            / persona
          </p>

          <div className="pl-tabs print-hide" role="tablist">
            {itinerary.days.map((d, i) => (
              <button
                key={d.day}
                type="button"
                role="tab"
                aria-selected={activeDay === i}
                className={`pl-tab${activeDay === i ? ' is-on' : ''}`}
                onClick={() => setActiveDay(i)}
              >
                Día {d.day}
              </button>
            ))}
          </div>

          {itinerary.days.map((d, i) => (
            <article
              key={d.day}
              className="pl-day"
              hidden={activeDay !== i}
            >
              <header className="pl-day__head">
                <h3>
                  Día {d.day}: {d.title}
                </h3>
                <div className="pl-zones">
                  {d.zones.map((z) => (
                    <span key={z} className="pl-zone">
                      {z}
                    </span>
                  ))}
                </div>
                {d.transport ? <p className="pl-muted">{d.transport}</p> : null}
              </header>
              <DayBlocks day={d} />
              {d.tips.length ? (
                <ul className="pl-tips">
                  {d.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              ) : null}
              {d.guideLinks?.length ? (
                <div className="pl-guides">
                  {d.guideLinks.map((g) => (
                    <a key={g.url} href={g.url}>
                      {g.title} →
                    </a>
                  ))}
                </div>
              ) : null}
            </article>
          ))}

          <div className="pl-print-days">
            {itinerary.days.map((d) => (
              <article key={`print-${d.day}`} className="pl-day">
                <header className="pl-day__head">
                  <h3>
                    Día {d.day}: {d.title}
                  </h3>
                </header>
                <DayBlocks day={d} />
              </article>
            ))}
          </div>

          <section className="pl-checklist">
            <h3>Checklist de preparación</h3>
            <ul>
              {itinerary.checklist.map((item) => (
                <li key={item}>
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(checklist[item])}
                      onChange={() =>
                        setChecklist((c) => ({ ...c, [item]: !c[item] }))
                      }
                    />
                    <span>{item}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <Emergencies />

          {itinerary.relatedSources && itinerary.relatedSources.length > 0 ? (
            <section className="pl-affiliates">
              <h3>Basado en estas guías y Reels de Explora Bangkok</h3>
              <ul>
                {itinerary.relatedSources.map((s) => (
                  <li key={`${s.type}-${s.url}`}>
                    <a
                      href={s.url}
                      target={s.type === 'reel' ? '_blank' : undefined}
                      rel={
                        s.type === 'reel' ? 'noopener noreferrer' : undefined
                      }
                    >
                      {s.type === 'reel' ? 'Reel · ' : 'Guía · '}
                      {s.title}
                    </a>
                    <p className="pl-muted">{s.excerpt}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="pl-affiliates">
            <h3>Recursos útiles para tu viaje</h3>
            <ul>
              {affiliates.map((a) => (
                <li key={a.id}>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                  >
                    {a.name}
                  </a>
                  <p>{a.blurb}</p>
                  <p className="pl-muted">
                    {a.discount ? `${a.discount}` : null}
                    {a.discount && a.code ? ' · ' : null}
                    {a.code ? (
                      <>
                        Código <code>{a.code}</code>
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </section>
      ) : null}
    </div>
  );
}
