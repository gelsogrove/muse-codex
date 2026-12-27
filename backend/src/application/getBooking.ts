import type { Admin } from '../domain/access';
import { BookingNotFound, countParticipants } from '../domain/bookings';
import { type Payment, paymentItems } from '../domain/payment';
import type { BookingDetail, BookingReader } from '../ports/bookingReader';

export type BookingWithPayment = Omit<BookingDetail, 'lines' | 'total' | 'paidOn' | 'cancelled'> & {
  cancelled?: true;
  participants: number;
  payment: Payment;
};

export async function getBooking(admin: Admin, bookings: BookingReader, id: number): Promise<BookingWithPayment> {
  const booking = await bookings.findById(id);
  if (!booking) {
    throw new BookingNotFound();
  }
  const { day, start, contact, guide, language, code, lines, total, paidOn, cancelled } = booking;
  return {
    id,
    day,
    start,
    participants: countParticipants(lines),
    contact,
    guide,
    language,
    code,
    payment: { status: 'paid', paidOn, ...paymentItems(lines, guide !== null), total },
    // Only when it is so.
    ...(cancelled && { cancelled }),
  };
}
