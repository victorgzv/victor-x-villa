import { useEffect, useMemo, useState, useTransition, type ReactNode } from 'react';
import { plannerAffiliates } from '../../lib/planner/affiliates.ts';
import {
  BUDGET_OPTIONS,
  COMPANION_OPTIONS,
  DURATION_OPTIONS,
  INTEREST_OPTIONS,
  MONTH_OPTIONS,
  NOTE_MAX_CHARS,
  PACE_OPTIONS,
  QUESTION_STEPS,
  mapsSearchUrl,
} from '../../lib/planner/constants.ts';
import { buildPreviewBlueprint } from '../../lib/planner/generate.ts';
import {
  loadAnswers,
  loadItinerary,
  saveAnswers,
  saveItinerary,
} from '../../lib/planner/storage.ts';
import type {
  FullItinerary,
  Interest,
  ItineraryDay,
  PlannerStatus,
  TripAnswers,
  TripBlueprint,
} from '../../lib/planner/types.ts';
import './planner.css';

type Phase = 'quiz' | 'preview' | 'unlocking' | 'itinerary' | 'error';

const emptyAnswers: TripAnswers = {
  duration: '8-10',
  month: 'Aún no lo sé',
  companion: 'pareja',
  budget: 'equilibrado',
  pace: 'equilibrado',
  interests: [],
  note: '',
};

function Chip({
  selected,
  onClick,
  children,
  multi,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      className={`pl-chip${selected ? ' is-on' : ''}`}
      aria-pressed={selected}
      data-multi={multi ? '1' : undefined}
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
    { key: 'afternoon', label: 'Tarde', block: day.afternoon },
    { key: 'evening', label: 'Noche', block: day.evening },
  ] as const;

  return (
    <div className="pl-slots">
      {slots.map(({ key, label, block }) => (
        <article key={key} className="pl-slot">
          <header className="pl-slot__head">
            <span className="pl-slot__label">{label}</span>
            <h4 className="pl-slot__title">{block.title}</h4>
          </header>
          <ul className="pl-slot__list">
            {block.activities.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          {block.tip ? <p className="pl-slot__tip">{block.tip}</p> : null}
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
    </div>
  );
}

export default function PlannerApp() {
  const [phase, setPhase] = useState<Phase>('quiz');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<TripAnswers>(emptyAnswers);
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

  // Boot: status + restore + Stripe return
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/planner/status');
        if (res.ok) {
          const data = (await res.json()) as PlannerStatus;
          if (!cancelled) setStatus(data);
        }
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
      const cancelledPay = params.get('cancelled');

      if (cancelledPay) {
        if (saved) {
          startTransition(() => {
            setBlueprint(buildPreviewBlueprint(saved));
            setPhase('preview');
          });
        }
        return;
      }

      if (sessionId) {
        const cached = loadItinerary(sessionId);
        if (cached) {
          if (!cancelled) {
            setItinerary(cached);
            setPhase('itinerary');
            setAnswers(cached.answers);
          }
          return;
        }
        if (!cancelled) {
          setPhase('unlocking');
          await unlockWithSession(sessionId, saved || emptyAnswers);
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
    if (step < QUESTION_STEPS.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    const bp = buildPreviewBlueprint(answers);
    setBlueprint(bp);
    setPhase('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    if (phase === 'preview') {
      setPhase('quiz');
      setStep(QUESTION_STEPS.length - 1);
      return;
    }
    if (step > 0) setStep((s) => s - 1);
  }

  async function startCheckout() {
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
        if (data.code === 'STRIPE_NOT_CONFIGURED') {
          setError(null);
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

  async function unlockWithSession(sessionId: string, trip: TripAnswers, preview = false) {
    setBusy(true);
    setError(null);
    setPhase('unlocking');
    try {
      const res = await fetch('/api/planner/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          answers: trip,
          preview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo desbloquear el itinerario.');
      }
      const full = data.itinerary as FullItinerary;
      const sid = data.sessionId || sessionId;
      saveItinerary(sid, full);
      setItinerary(full);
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

  async function startPreviewUnlock() {
    const sid = `preview_${crypto.randomUUID()}`;
    await unlockWithSession(sid, answers, true);
  }

  function copyShareLink() {
    const url = window.location.href;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const stepMeta = QUESTION_STEPS[step];
  const canContinue =
    step === 0
      ? Boolean(answers.duration)
      : step === 1
        ? Boolean(answers.companion)
        : step === 2
          ? Boolean(answers.budget && answers.pace)
          : step === 3
            ? answers.interests.length > 0
            : true;

  return (
    <div className="pl-app" data-pagefind-ignore>
      <header className="pl-hero">
        <p className="pl-eyebrow">Explora Bangkok</p>
        <h1 className="pl-title">Planificador con IA</h1>
        <p className="pl-lead">
          {phase === 'itinerary'
            ? 'Tu plan día a día, tips locales y checklist. Guárdalo, imprímelo o vuelve con el enlace.'
            : phase === 'preview'
              ? 'Aquí tienes el Día 1 completo. El resto se abre con un pago único de 5 €.'
              : 'Responde en 1 minuto, mira el Día 1 gratis y desbloquea tu itinerario completo por 5 €.'}
        </p>
        {status?.previewMode ? (
          <span className="pl-badge pl-badge--preview">Modo vista previa (sin cobro real)</span>
        ) : null}
      </header>

      {phase === 'quiz' ? (
        <section className="pl-panel" aria-labelledby="pl-step-title">
          <Progress step={step} total={QUESTION_STEPS.length} />
          <h2 id="pl-step-title" className="pl-step-title">
            {stepMeta.title}
          </h2>
          <p className="pl-step-hint">{stepMeta.hint}</p>

          {step === 0 ? (
            <div className="pl-block">
              <div className="pl-chips">
                {DURATION_OPTIONS.map((o) => (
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

          {step === 1 ? (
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

          {step === 2 ? (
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
            </div>
          ) : null}

          {step === 3 ? (
            <div className="pl-chips">
              {INTEREST_OPTIONS.map((o) => (
                <Chip
                  key={o.id}
                  multi
                  selected={answers.interests.includes(o.id)}
                  onClick={() => toggleInterest(o.id)}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="pl-block">
              <label className="pl-label" htmlFor="pl-note">
                Nota opcional (máx. {NOTE_MAX_CHARS})
              </label>
              <textarea
                id="pl-note"
                className="pl-textarea"
                maxLength={NOTE_MAX_CHARS}
                rows={3}
                placeholder="Ej. Llego a Don Mueang · Quiero evitar Patong · Primera vez en Asia…"
                value={answers.note}
                onChange={(e) => updateAnswers({ note: e.target.value })}
              />
              <p className="pl-muted">
                {answers.note.length}/{NOTE_MAX_CHARS}
              </p>
            </div>
          ) : null}

          <div className="pl-nav">
            <button
              type="button"
              className="btn"
              onClick={goBack}
              disabled={step === 0}
            >
              Atrás
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={goNext}
              disabled={!canContinue}
            >
              {step === QUESTION_STEPS.length - 1 ? 'Ver mi preview →' : 'Siguiente →'}
            </button>
          </div>
        </section>
      ) : null}

      {phase === 'preview' && blueprint ? (
        <section className="pl-panel pl-preview">
          <button type="button" className="pl-text-btn" onClick={goBack}>
            ← Editar respuestas
          </button>
          <h2 className="pl-step-title">Tu preview personalizado</h2>
          <p className="pl-step-hint">{blueprint.summary}</p>

          <div className="pl-route">
            {blueprint.route.map((r) => (
              <div key={r.city} className="pl-route__stop">
                <strong>{r.city}</strong>
                <span>
                  {r.nights} {r.nights === 1 ? 'noche' : 'noches'}
                </span>
              </div>
            ))}
          </div>

          <p className="pl-budget">
            Presupuesto diario estimado:{' '}
            <strong>
              {blueprint.dailyBudgetEur.min}–{blueprint.dailyBudgetEur.max} €
            </strong>{' '}
            / persona (orientativo)
          </p>

          <article className="pl-day pl-day--free">
            <header className="pl-day__head">
              <span className="pl-badge">Día 1 · gratis</span>
              <h3>
                Día {blueprint.day1.day}: {blueprint.day1.title}
              </h3>
              <p className="pl-muted">{blueprint.day1.city}</p>
            </header>
            <DayBlocks day={blueprint.day1} />
            {blueprint.day1.tips.length ? (
              <ul className="pl-tips">
                {blueprint.day1.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : null}
            {blueprint.day1.guideLinks?.length ? (
              <div className="pl-guides">
                {blueprint.day1.guideLinks.map((g) => (
                  <a key={g.url} href={g.url}>
                    {g.title} →
                  </a>
                ))}
              </div>
            ) : null}
          </article>

          <div className="pl-locked" aria-hidden="false">
            <h3 className="pl-locked__title">Días 2–{blueprint.days}</h3>
            <ul className="pl-locked__list">
              {blueprint.lockedDays.map((d) => (
                <li key={d.day} className="pl-locked__item">
                  <span>
                    Día {d.day}: {d.title}
                  </span>
                  <em>{d.city}</em>
                </li>
              ))}
            </ul>
            <div className="pl-locked__fog" />
          </div>

          <aside className="pl-paywall">
            <h3>
              Desbloquea tu itinerario completo de {blueprint.days} días · 5 € pago único · Acceso
              inmediato con Stripe
            </h3>
            <p>
              Itinerario interactivo día a día (mejor que un PDF), tips de Bangkok, checklist y
              recursos útiles. Un solo pago, sin suscripción.
            </p>
            {error ? <p className="pl-error">{error}</p> : null}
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
                  onClick={startPreviewUnlock}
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
          <p className="pl-step-hint">
            Verificamos el pago y generamos el plan día a día. Solo hace falta una generación.
          </p>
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
            <button type="button" className="btn" onClick={copyShareLink}>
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

          <h2 className="pl-step-title">Tu itinerario de {itinerary.days.length} días</h2>
          <p className="pl-step-hint">{itinerary.summary}</p>

          <div className="pl-route">
            {itinerary.route.map((r) => (
              <div key={r.city} className="pl-route__stop">
                <strong>{r.city}</strong>
                <span>
                  {r.nights} {r.nights === 1 ? 'noche' : 'noches'}
                </span>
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

          <div className="pl-tabs print-hide" role="tablist" aria-label="Días del viaje">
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
              className={`pl-day${activeDay === i ? ' is-active' : ''}`}
              hidden={activeDay !== i}
            >
              <header className="pl-day__head">
                <h3>
                  Día {d.day}: {d.title}
                </h3>
                <p className="pl-muted">
                  {d.city}
                  {d.transport ? ` · ${d.transport}` : ''}
                </p>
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

          {/* Print: all days */}
          <div className="pl-print-days">
            {itinerary.days.map((d) => (
              <article key={`print-${d.day}`} className="pl-day">
                <header className="pl-day__head">
                  <h3>
                    Día {d.day}: {d.title}
                  </h3>
                  <p className="pl-muted">{d.city}</p>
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

          <section className="pl-affiliates">
            <h3>Recursos útiles para tu viaje</h3>
            <ul>
              {affiliates.map((a) => (
                <li key={a.id}>
                  <a href={a.url} target="_blank" rel="sponsored noopener noreferrer">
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
