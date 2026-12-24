import type { Admin } from '../domain/access';
import { type CalendarSettings, checkCalendar } from '../domain/calendar';
import type { CalendarStore } from '../ports/calendarStore';

/** Replaces periods and special closures together; the single days are left as they are. */
export async function saveCalendarSettings(admin: Admin, store: CalendarStore, settings: CalendarSettings): Promise<void> {
  checkCalendar(settings);
  await store.saveSettings(settings);
}
