import type { Period } from '../../../api/calendar';
import type { Absence, AvailableStart, Guide, GuideDetails, Language } from '../../../api/guides';

/** In the order of the design. */
export const LANGUAGES: readonly { code: Language; name: string; flag: string }[] = [
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'en', name: 'Inglese', flag: '🇬🇧' },
  { code: 'fr', name: 'Francese', flag: '🇫🇷' },
  { code: 'es', name: 'Spagnolo', flag: '🇪🇸' },
  { code: 'de', name: 'Tedesco', flag: '🇩🇪' },
];

/** Monday first, as in the calendar. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];

export function orderedLanguages(languages: Language[]) {
  return LANGUAGES.filter(({ code }) => languages.includes(code));
}

/** The rows of the availability table: every start of every period. */
export function availabilityStarts(periods: Period[]): string[] {
  return [...new Set(periods.flatMap((period) => period.slotStarts))].filter(Boolean).sort();
}

export function withStart(
  availability: AvailableStart[],
  weekday: number,
  start: string,
  available: boolean,
): AvailableStart[] {
  // The starts that no period has today are kept: the table does not show them.
  const others = availability.filter((other) => other.weekday !== weekday || other.start !== start);
  return available ? [...others, { weekday, start }] : others;
}

export interface AbsenceRow extends Absence {
  /** Identifies the row on the screen only. */
  key: number;
}

export interface GuideForm extends Omit<GuideDetails, 'absences'> {
  absences: AbsenceRow[];
}

/** `guide` is null for a new one. */
export function toForm(guide: Guide | null): GuideForm {
  const absences = [...(guide?.absences ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  return {
    firstName: guide?.firstName ?? '',
    lastName: guide?.lastName ?? '',
    phone: guide?.phone ?? '',
    email: guide?.email ?? '',
    languages: guide?.languages ?? [],
    availability: guide?.availability ?? [],
    absences: absences.map((absence, key) => ({ ...absence, key })),
  };
}

/** What is sent to the server. */
export function toDetails(form: GuideForm): GuideDetails {
  return {
    // Spaces at the ends would change the order of the list.
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    phone: form.phone,
    email: form.email,
    languages: orderedLanguages(form.languages).map(({ code }) => code),
    availability: [...form.availability].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)),
    absences: form.absences.map(({ from, to }) => ({ from, to })),
  };
}

export function sameDetails(a: GuideForm, b: GuideForm): boolean {
  return JSON.stringify(toDetails(a)) === JSON.stringify(toDetails(b));
}
