import type { BookingSummary } from '../domain/bookings';
import { capitalize } from './capitalize';
import { type Language, translate } from './translate';
import { clockTime, dayName, fullDay, languageName } from './visitText';

interface VisitDetails {
  day: string;
  start: string;
  /** Both null without a guide. */
  guideName: string | null;
  visitLanguage: Language | null;
  people: number;
}

/** A visit as names and values, written in the language of the page. */
export function visitDetails(language: Language, visit: VisitDetails): [string, string][] {
  const { day, start, guideName, visitLanguage, people } = visit;
  return [
    [translate(language, 'summary.day'), dayName(language, day)],
    [translate(language, 'summary.time'), clockTime(language, start)],
    [
      translate(language, 'summary.guide'),
      guideName && visitLanguage
        ? `${guideName} (${languageName(language, visitLanguage)})`
        : translate(language, 'guide.none'),
    ],
    [translate(language, 'summary.people'), String(people)],
  ];
}

/**
 * The details of a booking made, with the year unlike on the screen: what carries them is kept,
 * and bookings run from one year into the next.
 */
export function bookingDetails(
  language: Language,
  booking: Pick<BookingSummary, 'day' | 'start' | 'language' | 'participants' | 'guideName'>,
): [string, string][] {
  const { day, start, guideName, language: visitLanguage, participants } = booking;
  const details = visitDetails(language, { day, start, guideName, visitLanguage, people: participants });
  details[0][1] = capitalize(fullDay(language, day));
  return details;
}
