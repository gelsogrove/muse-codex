import type { Admin } from '../domain/access';
import type { CalendarSettings } from '../domain/calendar';
import type { CalendarStore } from '../ports/calendarStore';

export async function getCalendarSettings(admin: Admin, store: CalendarStore): Promise<CalendarSettings> {
  return store.getSettings();
}
