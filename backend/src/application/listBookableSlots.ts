import { freeGuides, startsStillToCome } from '../domain/bookings';
import { type Language, LANGUAGES } from '../domain/guides';
import { bookableDays, museumTime } from '../domain/museumTime';
import type { Stores } from '../ports/inTransaction';

/** A guide free at a start, in one of their languages. */
export interface FreeGuide {
  id: number;
  /** The first name only. */
  name: string;
  language: Language;
}

export interface BookableDay {
  day: string;
  slots: { start: string; guides: FreeGuide[] }[];
}

/** Public: of the guides only the first name, the number and the language come out, nothing of the bookings. */
export async function listBookableSlots(
  { calendar, guides, bookings, pricesAndLimits }: Stores,
  now = new Date(),
): Promise<BookableDay[]> {
  const today = museumTime(now);
  const days = bookableDays(today.day);
  const [first, last] = [days[0], days[days.length - 1]];
  const [settings, choices, allGuides, booked, { maxSimultaneousVisits }] = await Promise.all([
    calendar.getSettings(),
    calendar.findDays(first, last),
    guides.findAll(),
    bookings.findConfirmed(first, last),
    pricesAndLimits.get(),
  ]);
  const chosen = new Map(choices.map(({ day, open }) => [day, open]));

  return days.map((day) => ({
    day,
    // A start stays without free guides too: it can be booked without one.
    slots: startsStillToCome(day, today, settings, chosen.get(day)).map((start) => ({
      start,
      guides: LANGUAGES.flatMap((language) =>
        freeGuides({ day, start }, language, allGuides, booked, maxSimultaneousVisits)
          .sort((a, b) => a.id - b.id)
          .map(({ id, firstName }) => ({ id, name: firstName, language })),
      ),
    })),
  }));
}
