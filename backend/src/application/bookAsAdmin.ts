import type { Admin } from '../domain/access';
import type { BookingReader } from '../ports/bookingReader';
import type { BookingStore } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import { confirmByEmail, type Mail } from './confirmByEmail';
import { type BookingRequest, createBooking } from './createBooking';

export interface AdminBookingResult {
  id: number;
  /** False when the same request had already made it. */
  created: boolean;
}

/**
 * The administrator books for someone, who gets the email of the visitors, in Italian, if there is an
 * address: whoever books on the phone may give none.
 */
export async function bookAsAdmin(
  admin: Admin,
  inTransaction: InTransaction,
  madeBookings: BookingStore,
  reader: BookingReader,
  request: BookingRequest,
  sizeConfirmed: boolean,
  /** Undefined without a mail service. */
  mail: Mail | undefined,
  clock: () => Date = () => new Date(),
): Promise<AdminBookingResult> {
  const { booking, created } = await createBooking(inTransaction, madeBookings, request, clock, {
    admin,
    sizeConfirmed,
  });
  const { email } = request.contact;
  // Before reading the number: if that fails, the request sent again books nothing, and would send nothing.
  if (created && email) {
    confirmByEmail(mail, 'it', booking, email, clock);
  }
  const id = await reader.findIdByRequestId(request.requestId);
  if (id === undefined) {
    throw new Error('Booking saved, but its number was not found');
  }
  return { id, created };
}
