import type { Admin } from '../domain/access';
import { countParticipants } from '../domain/bookings';
import type { BookingReader, BookingRow } from '../ports/bookingReader';

export type ListedBooking = Omit<BookingRow, 'lines' | 'cancelled' | 'entered'> & {
  participants: number;
  cancelled?: true;
  entered?: true;
};

/**
 * The bookings of a day, the cancelled and the entered ones marked, whether the day is now open or closed. Field by field: browsing the
 * days must not carry contacts, tariffs or codes.
 */
export async function listBookingsOfDay(admin: Admin, bookings: BookingReader, day: string): Promise<ListedBooking[]> {
  const rows = await bookings.findByDay(day);
  return rows.map(({ id, start, contactName, lines, guide, language, total, cancelled, entered }) => ({
    id,
    start,
    contactName,
    participants: countParticipants(lines),
    guide,
    language,
    total,
    // Only when it is so.
    ...(cancelled && { cancelled }),
    ...(entered && { entered }),
  }));
}
