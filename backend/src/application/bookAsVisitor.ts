import type { BookingStore } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import type { Language } from '../shared/translate';
import { confirmByEmail, type Mail } from './confirmByEmail';
import { type BookingRequest, type BookingResult, createBooking } from './createBooking';

/**
 * A visitor books, and a booking made now is confirmed by email too.
 */
export async function bookAsVisitor(
  inTransaction: InTransaction,
  madeBookings: BookingStore,
  request: BookingRequest,
  pageLanguage: Language,
  /** Undefined without a mail service. */
  mail: Mail | undefined,
  clock: () => Date = () => new Date(),
): Promise<BookingResult> {
  const result = await createBooking(inTransaction, madeBookings, request, clock);
  if (result.created) {
    confirmByEmail(mail, pageLanguage, result.booking, request.contact.email, clock);
  }
  return result;
}
