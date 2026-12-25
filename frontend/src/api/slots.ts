import type { CalendarDay } from './calendar';
import type { Language } from './guides';
import { read } from './http';

export type BookableDays = { status: 'ok'; data: CalendarDay[] } | { status: 'unavailable' };

/** Every day that can be booked for in the language, with its free times. */
export async function fetchSlots(language: Language): Promise<BookableDays> {
  const result = await read<CalendarDay[]>(
    `/api/slots?language=${language}`,
    (days) =>
      Array.isArray(days) &&
      days.length > 0 &&
      days.every(({ day, slots }) => typeof day === 'string' && Array.isArray(slots)),
  );
  // The visitors have no session that can expire: every failure is the same to them.
  return result.status === 'ok' ? result : { status: 'unavailable' };
}
