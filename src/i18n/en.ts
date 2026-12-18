import type { Dictionary } from './types.ts';

/**
 * English dictionary stub — ready for a future locale switch.
 * UI currently ships Spain Spanish (`es.ts`) as the default.
 */
export const en: Dictionary = {
  locale: 'en',
  chat: {
    sectionEyebrow: 'AI planner',
    sectionTitle: 'Plan your trip to Bangkok',
    sectionIntro:
      "Build day-by-day itineraries and get practical answers about Bangkok and Thailand with Explora Bangkok's assistant, in the voice of someone who lives here.",
    suggestedPromptsLabel: 'Try:',
    suggestedPrompts: [
      '3 easy days in Bangkok — what would you do?',
      'Where should I stay on a first visit?',
      'How do I get from the airport to the centre?',
      '10-day itinerary: Bangkok + the north',
    ],
    inputPlaceholder: 'Write your question…',
    send: 'Send',
    stop: 'Stop',
    clear: 'New conversation',
    typing: 'Typing…',
    emptyState:
      'Tell me how many days you have, your travel style, and what you fancy. We start from there.',
    errorTitle: 'Could not complete the reply',
    limitReached:
      'You have hit the message limit for now. Come back tomorrow or start a shorter conversation.',
    missingKey:
      'The planner is not configured yet (API key missing). Meanwhile, browse the guides on the site.',
    genericError: 'Something went wrong generating the reply. Try again in a moment.',
    assistantName: 'Explora Bangkok',
    you: 'You',
    charactersLeft: 'messages left in this conversation',
    offersTitle: 'Bookings & affiliates',
    offerGyg: 'GetYourGuide',
    offerAffiliate: 'Affiliate',
    offerOpen: 'View offer',
    offerCode: 'Code',
    offerDiscount: 'Discount',
    offerDisclosure:
      'Some links are affiliate: if you book through them, Explora Bangkok earns a commission at no extra cost to you.',
    openPanel: 'AI planner',
    closePanel: 'Close planner',
    openCta: 'Open planner →',
    maximizePanel: 'Maximize',
    restorePanel: 'Restore',
    validationEmpty: 'Write a question before sending.',
    validationTooLong: 'That message is too long (max 2000 characters).',
    validationSpam: 'Could not send the message. Reload the page and try again.',
  },
};

export default en;
