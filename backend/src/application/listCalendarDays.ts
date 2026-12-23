import type { Admin } from '../domain/access';
import { slotsOn } from '../domain/calendar';
import type { CalendarStore } from '../ports/calendarStore';

export interface CalendarDay {
  day: string;
  /** Empty when the museum is closed. */
  slots: string[];
}

/** `month` is 'YYYY-MM'. */
export async function listCalendarDays(admin: Admin, store: CalendarStore, month: string): Promise<CalendarDay[]> {
  const [year, monthNumber] = month.split('-').map(Number);
  // Day 0 of the following month is the last day of this one.
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`);

  const [settings, choices] = await Promise.all([store.getSettings(), store.findDays(days[0], days[length - 1])]);
  const chosen = new Map(choices.map(({ day, open }) => [day, open]));
  return days.map((day) => ({ day, slots: slotsOn(day, settings, chosen.get(day)) }));
}
