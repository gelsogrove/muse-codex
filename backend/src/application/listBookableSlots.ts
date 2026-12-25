import { slotsOn } from '../domain/calendar';
import { canLead, type Language } from '../domain/guides';
import { bookableDays, museumTime } from '../domain/museumTime';
import type { CalendarStore } from '../ports/calendarStore';
import type { GuideStore } from '../ports/guideStore';
import type { CalendarDay } from './listCalendarDays';

/** Public: only days and times come out, nothing about the guides. */
export async function listBookableSlots(
  calendarStore: CalendarStore,
  guideStore: GuideStore,
  language: Language,
  now = new Date(),
): Promise<CalendarDay[]> {
  const today = museumTime(now);
  const days = bookableDays(today.day);
  const [settings, choices, guides] = await Promise.all([
    calendarStore.getSettings(),
    calendarStore.findDays(days[0], days[days.length - 1]),
    guideStore.findAll(),
  ]);
  const chosen = new Map(choices.map(({ day, open }) => [day, open]));

  return days.map((day) => ({
    day,
    slots: slotsOn(day, settings, chosen.get(day)).filter(
      (start) =>
        // A visit that starts in this very minute has begun.
        (day !== today.day || start > today.time) &&
        guides.some((guide) => canLead(guide, { day, start }, language)),
    ),
  }));
}
