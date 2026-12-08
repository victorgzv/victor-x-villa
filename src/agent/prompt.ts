import type { Locale } from '../i18n/types.ts';
import { buildSystemPromptEs, SYSTEM_PROMPT_ES } from './prompt.es.ts';

/** Resolve the system prompt for a locale. Falls back to Spain Spanish. */
export function getSystemPrompt(locale: Locale = 'es'): string {
  switch (locale) {
    case 'es':
      return SYSTEM_PROMPT_ES;
    case 'en':
      // English prompt not authored yet — keep Spanish assistant voice for now.
      return SYSTEM_PROMPT_ES;
    default:
      return buildSystemPromptEs();
  }
}

export { SYSTEM_PROMPT_ES, buildSystemPromptEs };
