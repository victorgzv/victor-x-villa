import type { FullItinerary, ItineraryDay } from './types.ts';
import { mapsSearchUrl } from './constants.ts';

export interface MapPlace {
  id: string;
  day: number;
  label: string;
  query: string;
  lat: number;
  lng: number;
  mapsUrl: string;
  slot: 'morning' | 'afternoon' | 'evening';
}

/** Approximate coordinates for common Bangkok / Thailand map queries. */
const GEO: Record<string, { lat: number; lng: number }> = {
  'wat arun bangkok': { lat: 13.7437, lng: 100.4888 },
  'wat pho bangkok': { lat: 13.7465, lng: 100.4927 },
  'grand palace bangkok': { lat: 13.75, lng: 100.4915 },
  'chinatown bangkok': { lat: 13.7397, lng: 100.5087 },
  'yaowarat bangkok': { lat: 13.7401, lng: 100.5103 },
  'talat noi bangkok': { lat: 13.7345, lng: 100.5135 },
  'song wat bangkok': { lat: 13.7358, lng: 100.5098 },
  'asok bangkok': { lat: 13.7373, lng: 100.5604 },
  'sukhumvit bangkok': { lat: 13.7367, lng: 100.5612 },
  'siam bangkok': { lat: 13.746, lng: 100.534 },
  'chatuchak bangkok': { lat: 13.7999, lng: 100.5503 },
  'ari bangkok': { lat: 13.7796, lng: 100.5446 },
  'iconsiam bangkok': { lat: 13.7266, lng: 100.5101 },
  'maha nakhon bangkok': { lat: 13.7234, lng: 100.5277 },
  'khao san bangkok': { lat: 13.7589, lng: 100.4972 },
  'ayutthaya thailand': { lat: 14.3692, lng: 100.5877 },
  'maeklong railway market': { lat: 13.405, lng: 99.997 },
  'chiang mai thailand': { lat: 18.7883, lng: 98.9853 },
  'pai thailand': { lat: 19.3582, lng: 98.4408 },
  'phuket old town': { lat: 7.8848, lng: 98.3915 },
  'krabi thailand': { lat: 8.0863, lng: 98.9063 },
  'koh lanta': { lat: 7.6508, lng: 99.0415 },
  'bangkok': { lat: 13.7563, lng: 100.5018 },
};

function lookupCoords(query: string): { lat: number; lng: number } {
  const q = query.toLowerCase().trim();
  if (GEO[q]) return GEO[q];
  for (const [key, val] of Object.entries(GEO)) {
    if (q.includes(key) || key.includes(q.replace(/\s+bangkok$/, ''))) return val;
  }
  // Soft hash jitter around Bangkok so every pin is unique even for unknown queries.
  let h = 0;
  for (let i = 0; i < q.length; i++) h = (h * 31 + q.charCodeAt(i)) >>> 0;
  const lat = 13.7563 + ((h % 200) - 100) * 0.0012;
  const lng = 100.5018 + (((h >> 8) % 200) - 100) * 0.0012;
  return { lat, lng };
}

function placesFromDay(day: ItineraryDay): MapPlace[] {
  const slots = [
    { key: 'morning' as const, block: day.morning },
    { key: 'midday' as const, block: day.midday },
    { key: 'afternoon' as const, block: day.afternoon },
    { key: 'evening' as const, block: day.evening },
  ];
  const out: MapPlace[] = [];
  for (const { key, block } of slots) {
    if (!block) continue;
    const query = block.mapsQuery || `${block.title} ${day.city}`;
    const looked = lookupCoords(query);
    const lat =
      typeof block.lat === 'number' && block.lat >= 5 && block.lat <= 21
        ? block.lat
        : looked.lat;
    const lng =
      typeof block.lng === 'number' && block.lng >= 97 && block.lng <= 106
        ? block.lng
        : looked.lng;
    out.push({
      id: `d${day.day}-${key}`,
      day: day.day,
      label: block.title,
      query,
      lat,
      lng,
      mapsUrl: mapsSearchUrl(query),
      slot: key === 'midday' ? 'afternoon' : key,
    });
  }
  return out;
}

export function mapPlacesFromItinerary(itinerary: FullItinerary): MapPlace[] {
  return itinerary.days.flatMap(placesFromDay);
}

export const TRANSPORT_TIPS = [
  {
    title: 'BTS Skytrain',
    body: 'Ideal para Sukhumvit, Siam y Silom. Compra Rabbit Card o tickets en máquina; evita horas punta si puedes.',
  },
  {
    title: 'MRT',
    body: 'Conecta con BTS en Asok/Sukhumvit y Hua Lamphong. Útil para Chatuchak y el casco antiguo.',
  },
  {
    title: 'Chao Phraya Express Boat',
    body: 'Línea naranja/turística para Wat Arun, Grand Palace e Iconsiam. Mira el color del barco antes de subir.',
  },
  {
    title: 'Grab / Bolt',
    body: 'Mejor que taxis de calle para trayectos largos o de noche. Confirma el pin del mapa antes de pedir.',
  },
] as const;

export const LOCAL_PRACTICAL_TIPS = [
  'Lleva efectivo pequeño para mercados y templos; muchos sitios ya aceptan PromptPay/tarjeta.',
  'Viste hombros y rodillas cubiertas en templos; quítate los zapatos al entrar.',
  'El TDAC (tarjeta digital de llegada) se rellena online antes de volar: tenlo listo.',
  'El calor aprieta: hidrátate, usa protector solar y planifica siestas o cafés con aire acondicionado.',
  'Guarda captura de tu seguro, pasaporte y embajada offline por si pierdes el móvil.',
] as const;

export const AIRPORT_CHEAT_SHEET = [
  {
    code: 'BKK',
    name: 'Suvarnabhumi',
    body: 'Principal internacional. Airport Rail Link hasta Phaya Thai (conexión BTS). Taxi/Grab ~45–90 min al centro según tráfico.',
  },
  {
    code: 'DMK',
    name: 'Don Mueang',
    body: 'Low-cost y algunos vuelos domésticos. A1/A2 bus o Grab al centro. No lo confundas con BKK al comprar el billete.',
  },
] as const;
