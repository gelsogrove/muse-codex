import type { Language } from './translate';
import { capitalize } from './capitalize';

// Days and times are those of the museum: they are written as they are, in UTC.

// British English: day before month and 24 hours, as at the museum.
const localeOf = (language: Language) => (language === 'en' ? 'en-GB' : language);

function format(language: Language, options: Intl.DateTimeFormatOptions, date: string): string {
  return new Intl.DateTimeFormat(localeOf(language), { ...options, timeZone: 'UTC' }).format(new Date(date));
}

export function monthTitle(language: Language, month: string): string {
  return capitalize(format(language, { month: 'long', year: 'numeric' }, `${month}-01`));
}

export function weekdayInitials(language: Language): string[] {
  // 3 January 2028 is a Monday.
  return Array.from({ length: 7 }, (_, index) => format(language, { weekday: 'narrow' }, `2028-01-0${3 + index}`));
}

export function fullDay(language: Language, day: string): string {
  return format(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, day);
}

/** The heading of the chosen day. */
export function dayName(language: Language, day: string): string {
  return capitalize(format(language, { weekday: 'long', day: 'numeric', month: 'long' }, day));
}

export function clockTime(language: Language, time: string): string {
  return format(language, { hour: '2-digit', minute: '2-digit' }, `1970-01-01T${time}:00Z`);
}

// These write the names of languages with a small letter inside a sentence.
const SMALL_LANGUAGE_NAMES: Language[] = ['it', 'es', 'fr'];

/** With the capital letter only where the language of the page always writes it. */
export function languageInSentence(language: Language, visitLanguage: Language): string {
  const name = new Intl.DisplayNames(language, { type: 'language' }).of(visitLanguage) ?? visitLanguage;
  // Not left to Intl: Safari gives the names as written on their own, with the capital letter.
  return SMALL_LANGUAGE_NAMES.includes(language) ? name.toLocaleLowerCase(language) : name;
}

export function languageName(language: Language, visitLanguage: Language): string {
  return capitalize(languageInSentence(language, visitLanguage));
}

/** Euro cents, with the decimals only when there are cents. */
export function money(language: Language, cents: number): string {
  const digits = cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(localeOf(language), {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(cents / 100);
}
