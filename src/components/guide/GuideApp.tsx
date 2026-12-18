import { useEffect, useMemo, useState } from 'react';
import { plannerAffiliates } from '../../lib/planner/affiliates.ts';
import {
  BANGKOK_EMERGENCY_PHONES,
  mapsSearchUrl,
} from '../../lib/planner/constants.ts';
import {
  AIRPORT_CHEAT_SHEET,
  LOCAL_PRACTICAL_TIPS,
  TRANSPORT_TIPS,
  mapPlacesFromItinerary,
} from '../../lib/planner/places.ts';
import { loadChecklist, saveChecklist } from '../../lib/planner/storage.ts';
import type { FullItinerary, ItineraryDay } from '../../lib/planner/types.ts';
import GuideMap from './GuideMap.tsx';
import './guide.css';

function DayBlocks({
  day,
  onFocusPlace,
}: {
  day: ItineraryDay;
  onFocusPlace: (placeId: string) => void;
}) {
  const slots = [
    { key: 'morning' as const, label: 'Mañana', block: day.morning },
    { key: 'afternoon' as const, label: 'Tarde', block: day.afternoon },
    { key: 'evening' as const, label: 'Noche', block: day.evening },
  ];
  return (
    <div className="gd-slots">
      {slots.map(({ key, label, block }, idx) => {
        const placeId = `d${day.day}-${key}`;
        return (
          <article key={key} className="gd-slot">
            <header>
              <span>{label}</span>
              <h4>{block.title}</h4>
            </header>
            <ul>
              {block.activities.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            {block.tip ? <p className="gd-tip">{block.tip}</p> : null}
            <div className="gd-slot-actions">
              {block.mapsQuery ? (
                <a
                  className="gd-maps"
                  href={mapsSearchUrl(block.mapsQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir en Google Maps →
                </a>
              ) : null}
              <button
                type="button"
                className="gd-focus-map print-hide"
                onClick={() => onFocusPlace(placeId)}
              >
                Ver en el mapa
              </button>
            </div>
            {idx < slots.length - 1 && day.transport ? (
              <details className="gd-between print-hide">
                <summary>Cómo llegar al siguiente bloque</summary>
                <p>{day.transport}</p>
              </details>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

export default function GuideApp({
  itinerary,
  title,
  previewMode,
  advisoryUrl,
  guideId,
}: {
  itinerary: FullItinerary;
  title: string;
  previewMode: boolean;
  advisoryUrl: string | null;
  guideId?: string;
}) {
  const [activeDay, setActiveDay] = useState(0);
  const checklistKey = guideId || itinerary.sessionId || 'local';
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() =>
    typeof window !== 'undefined' ? loadChecklist(checklistKey) : {},
  );
  const [focusPlaceId, setFocusPlaceId] = useState<string | null>(null);
  const places = useMemo(() => mapPlacesFromItinerary(itinerary), [itinerary]);
  const affiliates = useMemo(
    () => plannerAffiliates(itinerary.answers),
    [itinerary.answers],
  );
  const bookingHref = advisoryUrl || '/cuenta/?advisory=1#asesoria';
  const dayNumber = itinerary.days[activeDay]?.day ?? null;

  useEffect(() => {
    saveChecklist(checklistKey, checklist);
  }, [checklist, checklistKey]);

  return (
    <div className="gd-app" data-pagefind-ignore>
      <header className="gd-hero">
        <p className="gd-eyebrow">Explora Bangkok · Guía privada</p>
        <h1>{title}</h1>
        <p className="gd-lead">{itinerary.summary}</p>
        {previewMode ? (
          <span className="gd-badge">Modo vista previa (sin cobro real)</span>
        ) : null}
        <div className="gd-toolbar print-hide">
          <button type="button" className="btn" onClick={() => window.print()}>
            Imprimir / PDF
          </button>
          <a className="btn" href="/cuenta/">
            Mis guías
          </a>
        </div>
      </header>

      <section className="gd-section" id="comun">
        <h2>Sección común · para todos los viajeros</h2>

        <article className="gd-block">
          <h3>Teléfonos útiles y emergencias</h3>
          <ul className="gd-phones">
            {BANGKOK_EMERGENCY_PHONES.map((p) => (
              <li key={p.number}>
                <strong>{p.label}</strong>{' '}
                <a href={`tel:${p.number.replace(/\D/g, '')}`}>{p.number}</a>
                {p.note ? <span> — {p.note}</span> : null}
              </li>
            ))}
          </ul>
          <p className="gd-muted">
            Guarda también el teléfono de tu embajada y el de tu seguro de viaje.
          </p>
        </article>

        <article className="gd-block">
          <h3>Cómo moverte por Bangkok</h3>
          <ul className="gd-transport">
            {TRANSPORT_TIPS.map((t) => (
              <li key={t.title}>
                <strong>{t.title}</strong>
                <p>{t.body}</p>
              </li>
            ))}
          </ul>
        </article>

        <article className="gd-block">
          <h3>Aeropuertos · chuleta rápida</h3>
          <ul className="gd-transport">
            {AIRPORT_CHEAT_SHEET.map((a) => (
              <li key={a.code}>
                <strong>
                  {a.code} · {a.name}
                </strong>
                <p>{a.body}</p>
              </li>
            ))}
          </ul>
        </article>

        <article className="gd-block">
          <h3>Tips prácticos locales</h3>
          <ul>
            {LOCAL_PRACTICAL_TIPS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </article>

        <article className="gd-block">
          <h3>Checklist de viaje</h3>
          <p className="gd-muted">
            Se guarda en este dispositivo. Márcalo mientras preparas la maleta.
          </p>
          <ul className="gd-check">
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
        </article>
      </section>

      <section className="gd-section" id="personalizada">
        <h2>Sección personalizada · a tu medida</h2>
        <p className="gd-muted">
          Rutas día a día, planes de mañana/tarde/noche, lugares con Maps y notas
          locales ancladas en el contenido de Explora Bangkok.
        </p>

        <div className="gd-tabs print-hide" role="tablist" aria-label="Días del itinerario">
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="gd-tab gd-tab--all"
            onClick={() => {
              setFocusPlaceId(null);
              document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Mapa
          </button>
          {itinerary.days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              role="tab"
              aria-selected={activeDay === i}
              className={`gd-tab${activeDay === i ? ' is-on' : ''}`}
              onClick={() => {
                setActiveDay(i);
                setFocusPlaceId(null);
              }}
            >
              Día {d.day}
            </button>
          ))}
        </div>

        {itinerary.days.map((d, i) => (
          <article key={d.day} className="gd-day" hidden={activeDay !== i}>
            <header>
              <h3>
                Día {d.day}: {d.title}
              </h3>
              <div className="gd-zones">
                {d.zones.map((z) => (
                  <span key={z}>{z}</span>
                ))}
              </div>
              {d.transport ? (
                <details className="gd-between">
                  <summary>Transporte del día</summary>
                  <p>{d.transport}</p>
                </details>
              ) : null}
            </header>
            <DayBlocks
              day={d}
              onFocusPlace={(id) => {
                setFocusPlaceId(id);
                document.getElementById('mapa')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'nearest',
                });
              }}
            />
            {d.tips.length ? (
              <ul className="gd-tips">
                {d.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : null}
          </article>
        ))}

        <div className="gd-print-days">
          {itinerary.days.map((d) => (
            <article key={`p-${d.day}`} className="gd-day">
              <h3>
                Día {d.day}: {d.title}
              </h3>
              {d.transport ? <p className="gd-muted">{d.transport}</p> : null}
              <DayBlocks day={d} onFocusPlace={() => {}} />
            </article>
          ))}
        </div>
      </section>

      <section className="gd-section" id="mapa">
        <h2>Mapa interactivo</h2>
        <p className="gd-muted print-hide">
          Filtrado al día activo. Toca «Ver en el mapa» en un stop para centrar el pin.
        </p>
        <GuideMap
          places={places}
          activeDay={dayNumber}
          focusPlaceId={focusPlaceId}
        />
      </section>

      {itinerary.relatedSources && itinerary.relatedSources.length > 0 ? (
        <section className="gd-section" id="fuentes">
          <h2>Basado en estas guías y Reels de Explora Bangkok</h2>
          <p className="gd-muted">
            Contenido real de Explora Bangkok alineado con lo que pediste
            (intereses, zona y notas). Se actualiza en cada build con nuevas guías
            y Reels de Instagram sincronizados.
          </p>
          <ul className="gd-sources">
            {itinerary.relatedSources.map((s) => (
              <li key={`${s.type}-${s.url}`}>
                <span className="gd-pill">
                  {s.type === 'guide' ? 'Guía' : 'Reel'}
                </span>
                <a
                  href={s.url}
                  target={s.type === 'reel' ? '_blank' : undefined}
                  rel={s.type === 'reel' ? 'noopener noreferrer' : undefined}
                >
                  {s.title}
                </a>
                {s.excerpt ? <p className="gd-muted">{s.excerpt}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="gd-section" id="afiliados">
        <h2>Actividades y recursos sugeridos</h2>
        <p className="gd-muted">
          GetYourGuide según tus intereses (código <code>VICTORXVILLA5</code>) y
          otros partners. IATI: 5 % de descuento para lectores de Explora Bangkok
          (sin claim de uso personal).
        </p>
        <ul className="gd-aff">
          {affiliates.map((a) => (
            <li key={a.id} className={a.suggested ? 'is-suggested' : undefined}>
              {a.suggested ? (
                <span className="gd-pill">Según tus intereses</span>
              ) : null}
              <a href={a.url} target="_blank" rel="sponsored noopener noreferrer">
                {a.name}
              </a>
              <p>{a.blurb}</p>
              <p className="gd-muted">
                {a.discount || null}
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

      <section className="gd-section gd-advisory" id="asesoria">
        <h2>Asesoría 1 a 1 con Explora Bangkok</h2>
        <p>
          ¿Quieres afinar hoteles, ritmo o una ruta a medida? Reserva una consulta
          personalizada de viaje con Explora Bangkok.
        </p>
        <a
          className="btn btn-primary"
          href={bookingHref}
          target={advisoryUrl ? '_blank' : undefined}
          rel={advisoryUrl ? 'noopener noreferrer' : undefined}
        >
          {advisoryUrl ? 'Reservar asesoría 1 a 1 →' : 'Contactar / pedir asesoría →'}
        </a>
        {!advisoryUrl ? (
          <p className="gd-muted">
            El enlace de reserva se configurará con <code>ADVISORY_BOOKING_URL</code>.
            Mientras tanto puedes escribir desde tu cuenta o Instagram
            (@victorxvilla).
          </p>
        ) : null}
      </section>
    </div>
  );
}
