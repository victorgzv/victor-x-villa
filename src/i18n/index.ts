import { es } from './es.ts';
import { en } from './en.ts';
import type { Dictionary, Locale } from './types.ts';

const dictionaries: Record<Locale, Dictionary> = { es, en };

export function getDictionary(locale: Locale = 'es'): Dictionary {
  return dictionaries[locale] ?? es;
}

export type { Dictionary, Locale, ChatDictionary } from './types.ts';
export { es, en };
