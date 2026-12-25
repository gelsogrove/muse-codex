import type { Language } from '../../i18n/translate';
import { capitalize } from '../../month';

// Days and times are those of the museum: they are written as they are, in UTC.

function format(language: Language, options: Intl.DateTimeFormatOptions, date: string): string {
  // British English: day before month and 24 hours, as at the museum.
  const locale = language === 'en' ? 'en-GB' : language;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(date));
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

export function languageName(language: Language, visitLanguage: Language): string {
  return capitalize(new Intl.DisplayNames(language, { type: 'language' }).of(visitLanguage) ?? visitLanguage);
}
