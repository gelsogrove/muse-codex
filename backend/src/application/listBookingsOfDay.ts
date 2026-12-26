import type { Admin } from '../domain/access';
import { countParticipants } from '../domain/bookings';
import type { BookingReader, BookingRow } from '../ports/bookingReader';

export type ListedBooking = Omit<BookingRow, 'lines'> & { participants: number };

/**
 * The confirmed bookings of a day, open or closed as the calendar is now. Field by field: browsing the
 * days must not carry contacts, tariffs or codes.
 */
export async function listBookingsOfDay(admin: Admin, bookings: BookingReader, day: string): Promise<ListedBooking[]> {
  const rows = await bookings.findByDay(day);
  return rows.map(({ id, start, contactName, lines, guide, language, total }) => ({
    id,
    start,
    contactName,
    participants: countParticipants(lines),
    guide,
    language,
    total,
  }));
}
