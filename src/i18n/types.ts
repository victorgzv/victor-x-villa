/** Typed i18n dictionary shape. Add locales by creating `en.ts`, etc. */
export type Locale = 'es' | 'en';

export interface ChatDictionary {
  sectionEyebrow: string;
  sectionTitle: string;
  sectionIntro: string;
  suggestedPromptsLabel: string;
  suggestedPrompts: string[];
  inputPlaceholder: string;
  send: string;
  stop: string;
  clear: string;
  typing: string;
  emptyState: string;
  errorTitle: string;
  limitReached: string;
  missingKey: string;
  genericError: string;
  assistantName: string;
  you: string;
  charactersLeft: string;
  offersTitle: string;
  offerGyg: string;
  offerAffiliate: string;
  offerOpen: string;
  offerCode: string;
  offerDiscount: string;
  offerDisclosure: string;
  openPanel: string;
  closePanel: string;
  openCta: string;
  maximizePanel: string;
  restorePanel: string;
  validationEmpty: string;
  validationTooLong: string;
  validationSpam: string;
}

export interface Dictionary {
  locale: Locale;
  chat: ChatDictionary;
}
