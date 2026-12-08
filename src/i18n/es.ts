import type { Dictionary } from './types.ts';

export const es: Dictionary = {
  locale: 'es',
  chat: {
    sectionEyebrow: 'Planificador IA',
    sectionTitle: 'Planifica tu viaje a Bangkok',
    sectionIntro:
      'Pregúntale al asistente de Explora Bangkok. Te ayuda a montar itinerarios día a día y a resolver dudas prácticas sobre la ciudad y Tailandia, con el tono de alguien que vive aquí.',
    suggestedPromptsLabel: 'Prueba con:',
    suggestedPrompts: [
      '3 días en Bangkok sin prisas: ¿qué harías?',
      '¿Dónde alojarme si es mi primera vez?',
      '¿Cómo ir del aeropuerto al centro sin líos?',
      'Itinerario de 10 días: Bangkok + norte',
    ],
    inputPlaceholder: 'Escribe tu pregunta…',
    send: 'Enviar',
    stop: 'Parar',
    clear: 'Nueva conversación',
    typing: 'Escribiendo…',
    emptyState:
      'Cuéntame cuántos días tienes, tu estilo de viaje y qué te apetece. Empezamos por ahí.',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    errorTitle: 'No se pudo completar la respuesta',
    limitReached:
      'Has llegado al límite de mensajes por ahora. Vuelve mañana o empieza una conversación nueva más corta.',
    missingKey:
      'El planificador no está configurado todavía (falta la clave de la API). Mientras tanto, echa un vistazo a las guías del sitio.',
    genericError: 'Ha habido un problema al generar la respuesta. Inténtalo de nuevo en un momento.',
    assistantName: 'Explora Bangkok',
    you: 'Tú',
    charactersLeft: 'mensajes restantes en esta conversación',
  },
};

export default es;
