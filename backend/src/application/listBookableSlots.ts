import { freeGuides, startsStillToCome } from '../domain/bookings';
import type { Language } from '../domain/guides';
import { bookableDays, museumTime } from '../domain/museumTime';
import type { Stores } from '../ports/inTransaction';
import type { CalendarDay } from './listCalendarDays';

/** Public: only days and times come out, nothing about the guides or the bookings. */
export async function listBookableSlots(
  { calendar, guides, bookings, pricesAndLimits }: Stores,
  language: Language,
  now = new Date(),
): Promise<CalendarDay[]> {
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
    slots: startsStillToCome(day, today, settings, chosen.get(day)).filter(
      (start) => freeGuides({ day, start }, language, allGuides, booked, maxSimultaneousVisits).length > 0,
    ),
  }));
}
