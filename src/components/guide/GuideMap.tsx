import { useEffect, useRef } from 'react';
import type { MapPlace } from '../../lib/planner/places.ts';
import 'leaflet/dist/leaflet.css';

const DAY_COLORS = [
  '#2457D6',
  '#0f766e',
  '#b45309',
  '#be123c',
  '#7c3aed',
  '#0369a1',
  '#15803d',
  '#c2410c',
];

type LeafletNS = typeof import('leaflet');

export default function GuideMap({
  places,
  activeDay,
  focusPlaceId,
}: {
  places: MapPlace[];
  /** 1-based day number to highlight; null = show all days. */
  activeDay: number | null;
  focusPlaceId?: string | null;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const layerRef = useRef<import('leaflet').LayerGroup | null>(null);
  const lineRef = useRef<import('leaflet').Polyline | null>(null);
  const LRef = useRef<LeafletNS | null>(null);
  const markersRef = useRef<
    Map<string, { marker: import('leaflet').Marker; place: MapPlace }>
  >(new Map());
  const placesKey = places.map((p) => p.id).join('|');

  useEffect(() => {
    if (!ref.current || places.length === 0) return;
    let cancelled = false;

    (async () => {
      const L = await import('leaflet');
      if (cancelled || !ref.current) return;
      LRef.current = L;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl:
          'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const isDark =
        document.documentElement.getAttribute('data-theme') === 'dark';
      const map = L.map(ref.current, { scrollWheelZoom: false }).setView(
        [places[0].lat, places[0].lng],
        12,
      );
      mapRef.current = map;
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
        className: isDark ? 'gd-tiles-dark' : undefined,
      }).addTo(map);

      const layer = L.layerGroup().addTo(map);
      layerRef.current = layer;

      const markers = new Map<
        string,
        { marker: import('leaflet').Marker; place: MapPlace }
      >();
      for (const p of places) {
        const color = DAY_COLORS[(p.day - 1) % DAY_COLORS.length];
        const icon = L.divIcon({
          className: 'gd-map-pin',
          html: `<span style="background:${color}">${p.day}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        const marker = L.marker([p.lat, p.lng], { icon });
        marker.bindPopup(
          `<strong>Día ${p.day} · ${escapeHtml(p.label)}</strong><br/><a href="${p.mapsUrl}" target="_blank" rel="noopener noreferrer">Abrir en Google Maps →</a>`,
        );
        markers.set(p.id, { marker, place: p });
      }
      markersRef.current = markers;

      // Apply initial filter once markers exist.
      applyFilter(activeDay, focusPlaceId);
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      markersRef.current = new Map();
      LRef.current = null;
    };
    // Re-init only when the place set changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesKey]);

  function applyFilter(day: number | null, focusId: string | null | undefined) {
    const map = mapRef.current;
    const layer = layerRef.current;
    const L = LRef.current;
    const markers = markersRef.current;
    if (!map || !layer || !L || markers.size === 0) return;

    layer.clearLayers();
    if (lineRef.current) {
      map.removeLayer(lineRef.current);
      lineRef.current = null;
    }
    const visible: MapPlace[] = [];
    for (const { marker, place } of markers.values()) {
      const show = day == null || place.day === day;
      if (show) {
        layer.addLayer(marker);
        visible.push(place);
        const el = marker.getElement();
        if (el) {
          el.classList.toggle('is-focus', focusId === place.id);
          el.classList.remove('is-dimmed');
        }
      }
    }

    // Route polyline for the selected day's stops (order = morning→…→evening).
    if (visible.length >= 2) {
      const color =
        day != null
          ? DAY_COLORS[(day - 1) % DAY_COLORS.length]
          : DAY_COLORS[0];
      lineRef.current = L.polyline(
        visible.map((p) => [p.lat, p.lng] as [number, number]),
        { color, weight: 3, opacity: 0.75, dashArray: '6 8' },
      ).addTo(map);
    }

    if (focusId && markers.has(focusId)) {
      const hit = markers.get(focusId)!;
      if (day == null || hit.place.day === day) {
        map.setView([hit.place.lat, hit.place.lng], 15, { animate: true });
        hit.marker.openPopup();
        return;
      }
    }

    if (visible.length === 1) {
      map.setView([visible[0].lat, visible[0].lng], 14, { animate: true });
    } else if (visible.length > 1) {
      const bounds = L.latLngBounds(visible.map((p) => [p.lat, p.lng] as [number, number]));
      map.fitBounds(bounds.pad(0.2), { maxZoom: 15 });
    }
  }

  useEffect(() => {
    applyFilter(activeDay, focusPlaceId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDay, focusPlaceId, placesKey]);

  if (!places.length) return null;

  return (
    <div className="gd-map-wrap">
      <div
        ref={ref}
        className="gd-map"
        role="img"
        aria-label="Mapa interactivo del itinerario"
      />
      <p className="gd-map-legend">
        {activeDay
          ? `Mostrando día ${activeDay} · toca un stop para centrar el pin · Google Maps en el popup`
          : 'Pines por día · elige un día arriba para filtrar · tiles OpenStreetMap'}
      </p>
    </div>
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
