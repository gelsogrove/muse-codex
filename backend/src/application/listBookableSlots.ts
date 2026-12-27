import { freeGuidesByLanguage, seatsLeft, startsStillToCome } from '../domain/bookings';
import type { Language } from '../domain/guides';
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
  /** The seats left only when a group of the largest size no longer fits. */
  slots: { start: string; guides: FreeGuide[]; seatsLeft?: number }[];
}

/**
 * Public: of the guides only the first name, the number and the language come out; of the bookings, only the
 * seats left of an almost full slot.
 */
export async function listBookableSlots(
  { calendar, guides, bookings, pricesAndLimits }: Stores,
  now = new Date(),
): Promise<BookableDay[]> {
  const today = museumTime(now);
  const days = bookableDays(today.day);
  const [first, last] = [days[0], days[days.length - 1]];
  const [settings, choices, allGuides, booked, { groupLimits, maxSimultaneousVisits, slotCapacity }] = await Promise.all([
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
    slots: startsStillToCome(day, today, settings, chosen.get(day)).flatMap((start) => {
      const left = seatsLeft({ day, start }, booked, slotCapacity);
      if (left === 0) {
        return [];
      }
      return {
        start,
        guides: freeGuidesByLanguage({ day, start }, allGuides, booked, maxSimultaneousVisits).map(
          ({ guide: { id, firstName }, language }) => ({ id, name: firstName, language }),
        ),
        ...(left < groupLimits.max && { seatsLeft: left }),
      };
    }),
  }));
}
