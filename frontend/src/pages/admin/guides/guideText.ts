import type { Period } from '../../../api/calendar';
import type {
  Absence,
  AvailableStart,
  Guide,
  GuideDetails,
  Language,
  Reassignment,
  SeenReassignment,
  VisitSlot,
} from '../../../api/guides';
import { longDay } from '../calendar/calendarText';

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

export function reassignmentText({ day, start, contactName, guide }: Reassignment): string {
  return `${longDay(day)}, ${start} · ${contactName}: passa a ${guide.firstName} ${guide.lastName}`;
}

export function seenReassignments(reassignments: Reassignment[]): SeenReassignment[] {
  return reassignments.map(({ bookingId, day, start, guide }) => ({ bookingId, day, start, guideId: guide.id }));
}

/** `outcome` says what did not happen. */
export function noOtherGuideText(outcome: string, slots: VisitSlot[]): string {
  const times = slots.map(({ day, start }) => `${longDay(day)} alle ${start}`).join(', ');
  return (
    `${outcome} In questi orari non c’è un’altra guida libera che parla la lingua della visita: ${times}. ` +
    'Prima modifica o cancella queste prenotazioni in «Prenotazioni», oppure rendi disponibile un’altra guida.'
  );
}
