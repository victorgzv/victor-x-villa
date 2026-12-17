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

export default function GuideMap({ places }: { places: MapPlace[] }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref.current || places.length === 0) return;
    let cancelled = false;
    let map: import('leaflet').Map | null = null;

    (async () => {
      const L = await import('leaflet');
      if (cancelled || !ref.current) return;

      // Fix default marker icons under Vite bundling.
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
      // OSM raster tiles (no API key). Dark mode uses a CSS filter on the pane.
      map = L.map(ref.current, { scrollWheelZoom: false }).setView(
        [places[0].lat, places[0].lng],
        12,
      );
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
        className: isDark ? 'gd-tiles-dark' : undefined,
      }).addTo(map);

      const bounds = L.latLngBounds([]);
      places.forEach((p, i) => {
        const color = DAY_COLORS[(p.day - 1) % DAY_COLORS.length];
        const icon = L.divIcon({
          className: 'gd-map-pin',
          html: `<span style="background:${color}">${p.day}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        const marker = L.marker([p.lat, p.lng], { icon }).addTo(map!);
        marker.bindPopup(
          `<strong>Día ${p.day} · ${p.label}</strong><br/><a href="${p.mapsUrl}" target="_blank" rel="noopener noreferrer">Abrir en Google Maps →</a>`,
        );
        bounds.extend([p.lat, p.lng]);
        if (i === 0) marker.openPopup();
      });
      if (places.length > 1) map.fitBounds(bounds.pad(0.2));
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [places]);

  if (!places.length) return null;

  return (
    <div className="gd-map-wrap">
      <div ref={ref} className="gd-map" role="img" aria-label="Mapa interactivo del itinerario" />
      <p className="gd-map-legend">
        Pines numerados por día · clic para Google Maps · tiles OpenStreetMap/CartoDB
      </p>
    </div>
  );
}
