import type { Admin } from '../domain/access';
import { slotsOn } from '../domain/calendar';
import type { CalendarStore } from '../ports/calendarStore';

/**
 * Opens or closes one day. A choice equal to what the rules say is not kept,
 * so that later changes of the rules apply to that day too.
 */
export async function setCalendarDay(admin: Admin, store: CalendarStore, day: string, open: boolean): Promise<void> {
  const openByRules = slotsOn(day, await store.getSettings()).length > 0;
  await (open === openByRules ? store.deleteDay(day) : store.saveDay(day, open));
}
