/**
 * Activity bank grounded in Explora Bangkok published guides.
 * Used for free Day-1 preview and deterministic full itineraries (preview mode / no OpenAI).
 */
import type { DayBlock, GuideLink, Interest, ItineraryDay } from './types.ts';

export type CityId =
  | 'Bangkok'
  | 'Ayutthaya'
  | 'Chiang Mai'
  | 'Pai'
  | 'Chiang Rai'
  | 'Phuket'
  | 'Krabi'
  | 'Koh Lanta'
  | 'Khao Sok';

interface DayTemplate {
  city: CityId;
  title: string;
  tags: Interest[];
  morning: DayBlock;
  afternoon: DayBlock;
  evening: DayBlock;
  tips?: string[];
  transport?: string;
  guideLinks?: GuideLink[];
}

export const DAY_TEMPLATES: DayTemplate[] = [
  {
    city: 'Bangkok',
    title: 'Llegada y primera noche en Bangkok',
    tags: ['bangkok', 'street-food'],
    morning: {
      title: 'Llegada y check-in',
      activities: [
        'Traslado desde Suvarnabhumi o Don Mueang al barrio elegido (Ari, Sukhumvit o Ratchathewi funcionan bien al llegar).',
        'Deja la maleta, ducha y un café con aire acondicionado antes de salir.',
      ],
      tip: 'Evita tuk-tuks fijados en la puerta del aeropuerto; usa Airport Rail Link + BTS, o Grab/Bolt.',
      mapsQuery: 'Suvarnabhumi Airport Bangkok',
    },
    afternoon: {
      title: 'Primer paseo suave',
      activities: [
        'Si aterrizas con energía: paseo corto por el barrio y un masaje de pies (30–45 min).',
        'Si llegas tarde: quédate cerca del hotel y reserva fuerza para mañana.',
      ],
      mapsQuery: 'Ari Bangkok',
    },
    evening: {
      title: 'Cena en Chinatown',
      activities: [
        'Cena en Yaowarat: fideos salteados, dumplings o sopa de calle.',
        'Vuelta en MRT o Grab; no te líes con trayectos largos el primer día.',
      ],
      tip: 'Lleva efectivo: muchos puestos no aceptan tarjeta.',
      mapsQuery: 'Yaowarat Road Bangkok',
    },
    tips: [
      'Rellena la TDAC gratis hasta 3 días antes del vuelo.',
      'Guía práctica: aeropuerto → centro.',
    ],
    transport: 'Airport Rail Link + BTS, o Grab/Bolt puerta a puerta.',
    guideLinks: [
      { title: 'Del aeropuerto al centro', url: '/guias/tailandia/aeropuerto-bangkok-al-centro/' },
      { title: 'Chinatown (Yaowarat)', url: '/guias/tailandia/chinatown-bangkok-yaowarat/' },
      { title: 'TDAC digital', url: '/guias/tailandia/tdac-tarjeta-llegada-digital-tailandia/' },
    ],
  },
  {
    city: 'Bangkok',
    title: 'Templos clásicos: Gran Palacio, Wat Pho y Wat Arun',
    tags: ['bangkok', 'templos'],
    morning: {
      title: 'Gran Palacio y Wat Phra Kaew',
      activities: [
        'Entra a las 8:30 para esquivar colas y calor.',
        'Hombros y rodillas cubiertos; calzado fácil de quitar.',
      ],
      tip: 'Si alguien te dice que «está cerrado hoy», ignóralo: es el timo clásico.',
      mapsQuery: 'Grand Palace Bangkok',
    },
    afternoon: {
      title: 'Wat Pho y ferry a Wat Arun',
      activities: [
        'Wat Pho y el Buda Reclinado (unos 10 min andando desde el Palacio).',
        'Ferry desde Tha Tien hasta Wat Arun; sube a la primera terraza del prang.',
      ],
      mapsQuery: 'Wat Pho Bangkok',
    },
    evening: {
      title: 'Atardecer junto al río',
      activities: [
        'Vuelve al río o quédate en un café con vistas en Thonburi.',
        'Cena ligera cerca de tu barrio para no cruzar la ciudad otra vez.',
      ],
      mapsQuery: 'Wat Arun Bangkok',
    },
    tips: [
      'Usa el río: dos templos «cerca» en el mapa pueden ser 1 h en coche.',
      'Entradas de templos: efectivo.',
    ],
    transport: 'A pie + ferry del Chao Phraya (bandera naranja si circula).',
    guideLinks: [
      { title: 'Bangkok en un día', url: '/guias/tailandia/bangkok-en-un-dia-itinerario/' },
      { title: 'Wat Pho', url: '/guias/tailandia/wat-pho-buda-reclinado-bangkok/' },
      { title: 'Wat Arun al amanecer', url: '/guias/tailandia/wat-arun-templo-amanecer-bangkok/' },
    ],
  },
  {
    city: 'Bangkok',
    title: 'Barrios, mercados y mirador',
    tags: ['bangkok', 'street-food', 'compras', 'rooftops'],
    morning: {
      title: 'Mercado o barrio creativo',
      activities: [
        'Fin de semana: Chatuchak (llega pronto). Entre semana: Talat Noi + Song Wat.',
        'Café en una casa antigua del barrio chino / Song Wat.',
      ],
      mapsQuery: 'Chatuchak Weekend Market Bangkok',
    },
    afternoon: {
      title: 'Parque y ritmo suave',
      activities: [
        'Lumphini o Benjakitti para respirar verde entre el tráfico.',
        'Masaje tailandés (60–90 min) si el calor aprieta.',
      ],
      mapsQuery: 'Lumphini Park Bangkok',
    },
    evening: {
      title: 'Rooftop o skywalk',
      activities: [
        'Atardecer en King Power Mahanakhon (reserva franja) o un rooftop con gasto mínimo.',
        'Cena en Silom / Sathorn después.',
      ],
      tip: 'Los rooftops son caros en bebidas; un skywalk a veces sale más claro de precio.',
      mapsQuery: 'King Power Mahanakhon Bangkok',
    },
    tips: [
      'BTS/MRT + caminatas cortas: Bangkok se come el día en taxis mal elegidos.',
    ],
    transport: 'BTS, MRT y algún tramo a pie.',
    guideLinks: [
      { title: 'Chatuchak', url: '/guias/tailandia/mercado-chatuchak-bangkok/' },
      { title: 'Talat Noi', url: '/guias/tailandia/talat-noi-bangkok/' },
      { title: 'Mahanakhon Skywalk', url: '/guias/tailandia/king-power-mahanakhon-skywalk/' },
      { title: 'Parques de Bangkok', url: '/guias/tailandia/parques-bangkok-lumphini-benchakitti/' },
    ],
  },
  {
    city: 'Bangkok',
    title: 'Día fotogénico y noche local',
    tags: ['bangkok', 'rooftops', 'compras'],
    morning: {
      title: 'Wat Suthat y el Columpio Gigante',
      activities: [
        'Fotos en el Giant Swing y visita rápida a Wat Suthat.',
        'Paseo por el barrio de Rattanakosin sin prisas.',
      ],
      mapsQuery: 'Giant Swing Bangkok',
    },
    afternoon: {
      title: 'Lugares fotogénicos',
      activities: [
        'Elige 2–3 spots de la guía de lugares fotogénicos (no intentes hacerlos todos).',
        'Escapa del sol del mediodía en un café con aire.',
      ],
      mapsQuery: 'Song Wat Road Bangkok',
    },
    evening: {
      title: 'Noche de barrio',
      activities: [
        'Cena de street food + un rooftop económico o un bar de azotea sin entrada.',
        'Si viajas en pareja: elige un rooftop con vistas al río.',
      ],
      mapsQuery: 'Riverfront rooftop Bangkok',
    },
    tips: ['Menos spots, más tiempo en cada uno: Bangkok castiga los itinerarios a tope sin pausas.'],
    guideLinks: [
      { title: 'Lugares fotogénicos', url: '/guias/tailandia/lugares-fotogenicos-bangkok/' },
      { title: 'Wat Suthat y el Columpio', url: '/guias/tailandia/wat-suthat-columpio-gigante-bangkok/' },
    ],
  },
  {
    city: 'Ayutthaya',
    title: 'Excursión a Ayutthaya',
    tags: ['templos', 'bangkok'],
    morning: {
      title: 'Salida temprano',
      activities: [
        'Tren o minivan desde Bangkok; llega a primera hora.',
        'Alquila bicicleta o tuk-tuk para el circuito de templos.',
      ],
      mapsQuery: 'Ayutthaya Historical Park',
    },
    afternoon: {
      title: 'Templos principales',
      activities: [
        'Wat Mahathat (la cabeza de Buda en las raíces), Wat Phra Si Sanphet y Wat Chaiwatthanaram.',
        'Come cerca del río antes de volver.',
      ],
      mapsQuery: 'Wat Mahathat Ayutthaya',
    },
    evening: {
      title: 'Vuelta a Bangkok',
      activities: [
        'Tren de regreso al atardecer.',
        'Cena ligera en tu barrio; mañana toca otro ritmo.',
      ],
    },
    tips: ['Un día basta si madrugas; no intentes ver «todos» los templos.'],
    transport: 'Tren o tour/minivan ida y vuelta.',
    guideLinks: [
      { title: 'Excursión a Ayutthaya', url: '/guias/tailandia/excursion-ayutthaya-desde-bangkok/' },
    ],
  },
  {
    city: 'Chiang Mai',
    title: 'Llegada a Chiang Mai y casco antiguo',
    tags: ['norte', 'templos'],
    morning: {
      title: 'Traslado y orientación',
      activities: [
        'Vuelo (~1 h) o llegada en tren nocturno; check-in cerca del casco antiguo o Nimman.',
        'Café y mapa mental: el «cuadrado» de murallas es tu ancla.',
      ],
      mapsQuery: 'Chiang Mai Old City',
    },
    afternoon: {
      title: 'Templos del casco',
      activities: [
        'Wat Chedi Luang y Wat Phra Singh sin prisas.',
        'Paseo por los fosos y murallas.',
      ],
      mapsQuery: 'Wat Chedi Luang Chiang Mai',
    },
    evening: {
      title: 'Mercado nocturno',
      activities: [
        'Si es domingo: Sunday Walking Street. Si no: Night Bazaar o puestos de Nimman.',
        'Prueba un khao soi en un local de confianza.',
      ],
      mapsQuery: 'Sunday Walking Street Chiang Mai',
    },
    tips: ['De noviembre a enero es la mejor ventana; feb–abr puede haber humo.'],
    transport: 'Avión desde Bangkok, o tren nocturno.',
    guideLinks: [
      { title: 'Cómo ir a Chiang Mai', url: '/guias/tailandia/bangkok-a-chiang-mai-como-ir/' },
      { title: 'Chiang Mai en 3 días', url: '/guias/tailandia/chiang-mai-en-3-dias-itinerario/' },
      { title: 'Dónde comer khao soi', url: '/guias/tailandia/khao-soi-chiang-mai-donde-comer/' },
    ],
  },
  {
    city: 'Chiang Mai',
    title: 'Doi Suthep, comida y ritmo local',
    tags: ['norte', 'templos', 'street-food'],
    morning: {
      title: 'Doi Suthep',
      activities: [
        'Sube a Wat Phra That Doi Suthep a primera hora (songthaew o Grab).',
        'Vistas de la ciudad si el día está claro.',
      ],
      mapsQuery: 'Doi Suthep Chiang Mai',
    },
    afternoon: {
      title: 'Barrio creativo',
      activities: [
        'Nimman: cafés, tiendas pequeñas y un masaje.',
        'Opcional: clase de cocina tailandesa (reserva con antelación).',
      ],
      mapsQuery: 'Nimmanhaemin Chiang Mai',
    },
    evening: {
      title: 'Noche suave',
      activities: [
        'Cena en un local de norteños; evita cadenas genéricas del centro.',
        'Vuelta temprana si mañana sales de excursión.',
      ],
    },
    tips: ['Moverse: songthaew rojos, Grab y algo a pie. Guía de transporte en el sitio.'],
    guideLinks: [
      { title: 'Moverse por Chiang Mai', url: '/guias/tailandia/moverse-por-chiang-mai-transporte/' },
      { title: 'Guía de Chiang Mai', url: '/guias/tailandia/guia-chiang-mai/' },
    ],
  },
  {
    city: 'Chiang Mai',
    title: 'Doi Inthanon (día completo)',
    tags: ['norte'],
    morning: {
      title: 'Salida a la montaña',
      activities: [
        'Tour o coche con conductor hacia Doi Inthanon (la cima de Tailandia).',
        'Cascadas Wachirathan / Sirithan por la mañana.',
      ],
      mapsQuery: 'Doi Inthanon National Park',
    },
    afternoon: {
      title: 'Pagodas y sendero',
      activities: [
        'Pagodas reales y, si está abierto, sendero Kew Mae Pan (cerrado jun–oct).',
        'Café de montaña antes de bajar.',
      ],
    },
    evening: {
      title: 'Regreso a Chiang Mai',
      activities: [
        'Cena ligera; el día en montaña cansa más de lo que parece.',
      ],
    },
    tips: ['Lleva capa fina: arriba refresca incluso en temporada seca.'],
    transport: 'Tour organizado o coche privado.',
    guideLinks: [
      { title: 'Doi Inthanon desde Chiang Mai', url: '/guias/tailandia/doi-inthanon-desde-chiang-mai/' },
    ],
  },
  {
    city: 'Pai',
    title: 'Curvas a Pai y atardecer en el cañón',
    tags: ['norte'],
    morning: {
      title: 'Chiang Mai → Pai',
      activities: [
        'Furgoneta por la carretera 1095 (~3 h, 762 curvas). Pastilla para el mareo si la necesitas.',
        'Check-in en bungaló o guest house céntrico.',
      ],
      mapsQuery: 'Pai Thailand',
    },
    afternoon: {
      title: 'Paseo por Pai',
      activities: [
        'Puente de bambú, río y cafés del centro.',
        'Si alquilas moto: solo con experiencia real en curvas.',
      ],
    },
    evening: {
      title: 'Pai Canyon al atardecer',
      activities: [
        'Llega con luz; el terreno es irregular y resbala.',
        'Cena en el walking street nocturno.',
      ],
      mapsQuery: 'Pai Canyon',
    },
    tips: ['Pai se disfruta lento; no lo trates como checklist.'],
    transport: 'Minivan desde Chiang Mai.',
    guideLinks: [
      { title: 'Guía de Pai', url: '/guias/tailandia/guia-pai-tailandia/' },
      { title: 'Pai Canyon al atardecer', url: '/guias/tailandia/pai-canyon-atardecer/' },
    ],
  },
  {
    city: 'Pai',
    title: 'Aguas termales y alrededores',
    tags: ['norte'],
    morning: {
      title: 'Aguas termales',
      activities: [
        'Sai Ngam / pozas termales por la mañana, antes del calor.',
        'Desayuno tardío a la vuelta.',
      ],
      mapsQuery: 'Sai Ngam hot springs Pai',
    },
    afternoon: {
      title: 'Ritmo Pai',
      activities: [
        'Hamaca, libro o un café largo.',
        'Opcional: templo blanco pequeño o mirador cercano.',
      ],
    },
    evening: {
      title: 'Noche local',
      activities: [
        'Mercado nocturno y música en vivo si te apetece ambiente backpacker.',
      ],
    },
    tips: ['Si viajas en familia, prioriza termales y río frente a fiesta nocturna.'],
    guideLinks: [
      { title: 'Aguas termales Sai Ngam', url: '/guias/tailandia/aguas-termales-sai-ngam-pai/' },
    ],
  },
  {
    city: 'Chiang Rai',
    title: 'Templo Blanco y alrededores',
    tags: ['norte', 'templos'],
    morning: {
      title: 'Wat Rong Khun',
      activities: [
        'Templo Blanco a primera hora (menos gente, mejor luz).',
        'Fotos exteriores; respeta las zonas restringidas.',
      ],
      mapsQuery: 'Wat Rong Khun White Temple',
    },
    afternoon: {
      title: 'Templo Azul y Wat Huay Pla Kang',
      activities: [
        'Circuito de templos modernos de Chiang Rai.',
        'Café en la ciudad antes del atardecer.',
      ],
      mapsQuery: 'Blue Temple Chiang Rai',
    },
    evening: {
      title: 'Noche en Chiang Rai',
      activities: [
        'Cena en el night bazaar; ritmo más calmado que Chiang Mai.',
      ],
    },
    tips: ['Desde Chiang Mai: bus o furgoneta (~3–4 h).'],
    transport: 'Bus/furgoneta desde Chiang Mai o Pai (vía Chiang Mai).',
    guideLinks: [
      { title: 'Templo Blanco', url: '/guias/tailandia/templo-blanco-chiang-rai-wat-rong-khun/' },
      { title: 'Templo Azul y Huay Pla Kang', url: '/guias/tailandia/templo-azul-y-wat-huay-pla-kang-chiang-rai/' },
      { title: 'Chiang Rai en 3 días', url: '/guias/tailandia/guia-chiang-rai-3-dias/' },
    ],
  },
  {
    city: 'Phuket',
    title: 'Llegada a Phuket y Old Town',
    tags: ['playas'],
    morning: {
      title: 'Vuelo Bangkok → Phuket',
      activities: [
        'Vuelo de poco más de 1 h; traslado al alojamiento (Patong es ruidoso; Kata/Karon o Old Town suelen ir mejor).',
      ],
      mapsQuery: 'Phuket Airport',
    },
    afternoon: {
      title: 'Phuket Old Town',
      activities: [
        'Casas sino-portuguesas, cafés y murales.',
        'Si es domingo: Walking Street market.',
      ],
      mapsQuery: 'Phuket Old Town',
    },
    evening: {
      title: 'Cena con brisa',
      activities: [
        'Mariscos o cocina sureña; evita la zona más saturada de Patong si buscas calma.',
      ],
    },
    tips: ['Reserva vuelos internos con antelación en temporada alta (nov–abr).'],
    transport: 'Avión doméstico + Grab/taxi del aeropuerto.',
    guideLinks: [
      { title: 'Phuket en 3 días', url: '/guias/tailandia/guia-phuket-3-dias/' },
      { title: 'Tailandia en 10 días', url: '/guias/tailandia/tailandia-10-dias-bangkok-phuket-krabi/' },
    ],
  },
  {
    city: 'Phuket',
    title: 'Gran Buda, playas del sur y Promthep',
    tags: ['playas', 'templos'],
    morning: {
      title: 'Gran Buda y Wat Chalong',
      activities: [
        'Gran Buda por la mañana; Wat Chalong de camino al sur.',
      ],
      mapsQuery: 'Big Buddha Phuket',
    },
    afternoon: {
      title: 'Playas del sur',
      activities: [
        'Nai Harn o Kata Noi: baño y sombra.',
        'Evita el sol de mediodía sin pausa; el UV en el sur pega fuerte.',
      ],
      mapsQuery: 'Nai Harn Beach Phuket',
    },
    evening: {
      title: 'Atardecer en Promthep',
      activities: [
        'Cabo Promthep al atardecer; llega 45 min antes.',
        'Cena de vuelta hacia tu zona.',
      ],
      mapsQuery: 'Promthep Cape Phuket',
    },
    tips: ['Freedom Beach es bonita pero saturada; valora si te merece la pena el traslado.'],
    guideLinks: [
      { title: 'Freedom Beach', url: '/guias/tailandia/freedom-beach-phuket/' },
    ],
  },
  {
    city: 'Phuket',
    title: 'Excursión en barco (Phi Phi o Phang Nga)',
    tags: ['playas'],
    morning: {
      title: 'Salida en barco',
      activities: [
        'Phi Phi (Maya Bay / Pileh) o bahía de Phang Nga (James Bond Island).',
        'Elige tour con grupo pequeño si puedes; el mar marea: pastilla preventiva.',
      ],
      mapsQuery: 'Phang Nga Bay',
    },
    afternoon: {
      title: 'Islas y snorkel',
      activities: [
        'Sigue el ritmo del tour; hidrátate y usa crema reef-safe.',
      ],
    },
    evening: {
      title: 'Regreso y cena suave',
      activities: [
        'Ducha, cena ligera y cama temprana: el sol + barco agotan.',
      ],
    },
    tips: ['Compara GetYourGuide u operadores locales; lee cancelación por clima.'],
  },
  {
    city: 'Krabi',
    title: 'De Phuket a Krabi / Railay',
    tags: ['playas'],
    morning: {
      title: 'Traslado',
      activities: [
        'Ferry (2–3 h en temporada seca) o furgoneta (~3 h) hacia Ao Nang / Krabi.',
        'Si te alojas en Railay: último tramo en longtail.',
      ],
      mapsQuery: 'Ao Nang Krabi',
    },
    afternoon: {
      title: 'Primera playa',
      activities: [
        'Railay West o playa cercana a Ao Nang para soltar el viaje.',
      ],
      mapsQuery: 'Railay Beach Krabi',
    },
    evening: {
      title: 'Atardecer entre acantilados',
      activities: [
        'Paseo a Phra Nang si estás en Railay; cena con vistas a la caliza.',
      ],
    },
    tips: ['Ao Nang es práctico para tours; Railay es más especial pero solo accesible por barco.'],
    transport: 'Ferry o furgoneta + longtail.',
  },
  {
    city: 'Krabi',
    title: 'Railay a fondo',
    tags: ['playas'],
    morning: {
      title: 'Playas y cueva',
      activities: [
        'Railay West + cueva de la princesa en Phra Nang.',
        'Mirador corto (empinado, con cuerdas): solo si vas con buen calzado.',
      ],
      mapsQuery: 'Phra Nang Cave Beach',
    },
    afternoon: {
      title: 'Escalada o sombra',
      activities: [
        'Prueba de escalada (Railay es meca) o hamaca bajo sombra.',
      ],
    },
    evening: {
      title: 'Noche tranquila',
      activities: [
        'Cena temprana; mañana toca tour de islas.',
      ],
    },
    tips: ['Lleva efectivo: en Railay los cajeros y precios son peores.'],
  },
  {
    city: 'Krabi',
    title: 'Tour de islas (4 islas o Hong)',
    tags: ['playas'],
    morning: {
      title: 'Salida desde Ao Nang',
      activities: [
        'Tour 4 islas (Poda, Chicken, Tup, Phra Nang) o islas Hong.',
        'Pregunta si la tasa del parque nacional va incluida.',
      ],
      mapsQuery: 'Four Islands Tour Krabi',
    },
    afternoon: {
      title: 'Snorkel y lagunas',
      activities: [
        'Sigue al guía; en marea baja Tup–Chicken se unen andando.',
      ],
    },
    evening: {
      title: 'Vuelta a tierra',
      activities: [
        'Masaje de pies en Ao Nang y cena.',
      ],
    },
    tips: ['Alternativa en tierra: Cueva del Tigre + Emerald Pool si el mar está cerrado.'],
  },
  {
    city: 'Koh Lanta',
    title: 'Llegada a Koh Lanta',
    tags: ['playas'],
    morning: {
      title: 'Traslado a Lanta',
      activities: [
        'Ferry / minivan desde Krabi o Phuket; check-in en la costa oeste.',
      ],
      mapsQuery: 'Koh Lanta Thailand',
    },
    afternoon: {
      title: 'Primera playa',
      activities: [
        'Long Beach o playas del sur: ritmo lento, menos ruido que Phuket.',
      ],
    },
    evening: {
      title: 'Atardecer en la playa',
      activities: [
        'Cena playera; Lanta brilla con noches calmadas.',
      ],
    },
    tips: ['Ideal para alargar un itinerario de 10 días a 14.'],
    guideLinks: [
      { title: 'Guía de Koh Lanta', url: '/guias/tailandia/guia-koh-lanta/' },
      { title: 'Cómo ir de Phuket a Koh Lanta', url: '/guias/tailandia/phuket-a-koh-lanta-como-ir/' },
    ],
  },
  {
    city: 'Koh Lanta',
    title: 'Excursión a islas desde Lanta',
    tags: ['playas'],
    morning: {
      title: 'Salida en barco',
      activities: [
        'Excursión a islas vecinas (según temporada y operador).',
      ],
      mapsQuery: 'Koh Lanta island tours',
    },
    afternoon: {
      title: 'Snorkel',
      activities: [
        'Agua y pausas a la sombra; rehidrátate.',
      ],
    },
    evening: {
      title: 'Noche lenta',
      activities: [
        'Cena y descanso; opcional: masaje.',
      ],
    },
    guideLinks: [
      { title: 'Excursiones desde Koh Lanta', url: '/guias/tailandia/excursiones-desde-koh-lanta-islas/' },
    ],
  },
  {
    city: 'Khao Sok',
    title: 'Selva y lago Cheow Lan',
    tags: ['playas', 'norte'],
    morning: {
      title: 'Entrada a Khao Sok',
      activities: [
        'Traslado desde Phuket/Krabi/Surat; check-in en bungaló de selva.',
      ],
      mapsQuery: 'Khao Sok National Park',
    },
    afternoon: {
      title: 'Lago Cheow Lan',
      activities: [
        'Longtail por el lago entre picos de caliza; opcional: bungaló flotante (noche extra).',
      ],
      mapsQuery: 'Cheow Lan Lake',
    },
    evening: {
      title: 'Sonidos de selva',
      activities: [
        'Cena en el lodge; noche temprana.',
      ],
    },
    tips: ['Encaja bien entre playas del sur y un ritmo distinto.'],
    guideLinks: [
      { title: 'Guía de Khao Sok', url: '/guias/tailandia/guia-khao-sok/' },
      {
        title: 'Bungalós flotantes Cheow Lan',
        url: '/guias/tailandia/bungalos-flotantes-lago-cheow-lan-khao-sok/',
      },
    ],
  },
  {
    city: 'Bangkok',
    title: 'Día comodín / buffer o compras',
    tags: ['bangkok', 'compras'],
    morning: {
      title: 'Sin prisas',
      activities: [
        'Buffer para retrasos, jet lag o un plan que se alargó.',
        'Opcional: compras en Siam / Terminal 21 o un spa largo.',
      ],
      mapsQuery: 'Siam Square Bangkok',
    },
    afternoon: {
      title: 'Masajes y cafés',
      activities: [
        'Masaje de 90 min + café con aire.',
        'Empaqueta con calma si vuelas mañana.',
      ],
    },
    evening: {
      title: 'Última cena',
      activities: [
        'Vuelve a tu puesto favorito de street food o un rooftop de despedida.',
      ],
    },
    tips: ['Deja siempre un día flexible en viajes de 10+ días.'],
    guideLinks: [
      { title: 'Dónde alojarse en Bangkok', url: '/guias/tailandia/donde-alojarse-en-bangkok-barrios/' },
    ],
  },
];

/** Soften the invalid tag cast for Pai relax day */
export function templateMatches(tags: Interest[], interests: Interest[]): number {
  if (interests.length === 0) return tags.includes('bangkok') ? 1 : 0;
  return tags.filter((t) => (interests as string[]).includes(t)).length;
}

export function materializeDay(
  template: DayTemplate,
  dayNumber: number,
  paceTips: string[],
): ItineraryDay {
  return {
    day: dayNumber,
    title: template.title,
    city: template.city,
    morning: template.morning,
    afternoon: template.afternoon,
    evening: template.evening,
    tips: [...(template.tips ?? []), ...paceTips].filter(Boolean),
    transport: template.transport,
    guideLinks: template.guideLinks,
  };
}
