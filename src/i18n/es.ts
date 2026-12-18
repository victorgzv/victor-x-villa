import type { Dictionary } from './types.ts';

export const es: Dictionary = {
  locale: 'es',
  chat: {
    sectionEyebrow: 'Planificador IA',
    sectionTitle: 'Planifica tu viaje a Bangkok',
    sectionIntro:
      'Monta itinerarios día a día y resuelve dudas prácticas sobre Bangkok y Tailandia con el asistente de Explora Bangkok, con el tono de alguien que vive aquí.',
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
    errorTitle: 'No se pudo completar la respuesta',
    limitReached:
      'Has llegado al límite de mensajes por ahora. Vuelve mañana o empieza una conversación nueva más corta.',
    missingKey:
      'El planificador no está configurado todavía (falta la clave de la API). Mientras tanto, echa un vistazo a las guías del sitio.',
    genericError: 'Ha habido un problema al generar la respuesta. Inténtalo de nuevo en un momento.',
    assistantName: 'Explora Bangkok',
    you: 'Tú',
    charactersLeft: 'mensajes restantes en esta conversación',
    offersTitle: 'Reservas y afiliados',
    offerGyg: 'GetYourGuide',
    offerAffiliate: 'Afiliado',
    offerOpen: 'Ver oferta',
    offerCode: 'Código',
    offerDiscount: 'Descuento',
    offerDisclosure:
      'Algunos enlaces son de afiliado: si reservas a través de ellos, Explora Bangkok recibe una comisión sin coste extra para ti.',
    openPanel: 'Planificador IA',
    closePanel: 'Cerrar planificador',
    openCta: 'Abrir planificador →',
    maximizePanel: 'Maximizar',
    restorePanel: 'Restaurar',
    validationEmpty: 'Escribe una pregunta antes de enviar.',
    validationTooLong: 'El mensaje es demasiado largo (máximo 2000 caracteres).',
    validationSpam: 'No se pudo enviar el mensaje. Recarga la página e inténtalo de nuevo.',
  },
};

export default es;
