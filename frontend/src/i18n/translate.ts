import type { Language } from '../api/guides';
import de from './de';
import en, { type MessageKey } from './en';
import es from './es';
import fr from './fr';
import it from './it';

export type { Language, MessageKey };

const MESSAGES: Record<Language, Record<MessageKey, string>> = { it, en, es, fr, de };

export const LANGUAGES = Object.keys(MESSAGES) as Language[];

/** The language of the browser when it is one of the five, English otherwise. */
export function interfaceLanguage(browserLanguage: string): Language {
  const code = browserLanguage.slice(0, 2).toLowerCase();
  return LANGUAGES.find((language) => language === code) ?? 'en';
}

export function translate(language: Language, key: MessageKey, values: Record<string, string> = {}): string {
  return MESSAGES[language][key].replace(/\{(\w+)\}/g, (place, name: string) => values[name] ?? place);
}

/** The language of the interface: the visitor cannot change it. */
export const language = interfaceLanguage(navigator.language);

export const t = (key: MessageKey, values?: Record<string, string>) => translate(language, key, values);

/** The text for a number of things: the five languages only need one and other. */
export function plural(language: Language, count: number, one: MessageKey, other: MessageKey): string {
  const key = new Intl.PluralRules(language).select(count) === 'one' ? one : other;
  return translate(language, key, { count: String(count) });
}
