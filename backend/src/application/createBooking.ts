import { newBookingCode } from '../domain/bookingCode';
import {
  BookingCancelled,
  type BookingSummary,
  type Contact,
  countParticipants,
  SlotNotAvailable,
} from '../domain/bookings';
import { canBeBooked, museumTime } from '../domain/museumTime';
import { priceBooking } from '../domain/pricing';
import type { BookingStore, SavedBooking } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import { type AdminBooking, checkVisit, type VisitRequest } from './checkVisit';

export type BookingRequest = VisitRequest & {
  /** Chosen by the client: the same request sent again makes no second booking. */
  requestId: string;
  contact: Contact;
};

export interface BookingResult {
  booking: BookingSummary;
  /** False when the same request had already made it. */
  created: boolean;
}

function summaryOf({ day, start, language, lines, total, guideName, code }: SavedBooking): BookingSummary {
  return { day, start, language, participants: countParticipants(lines), total, guideName, code };
}

/** The visitor is not given a cancelled booking as if it were good; the administrator reads that it is so. */
function alreadyMade(saved: SavedBooking, byAdmin: AdminBooking | undefined): BookingResult {
  if (saved.cancelled && !byAdmin) {
    throw new BookingCancelled();
  }
  return { created: false, booking: summaryOf(saved) };
}

/**
 * A visit is booked and paid, with a simulated payment. By a visitor, or by the administrator, who has no
 * limit of months ahead and can confirm a group outside the limits: every other rule is the same.
 */
export async function createBooking(
  inTransaction: InTransaction,
  /** Reads outside the transaction. */
  madeBookings: BookingStore,
  request: BookingRequest,
  clock: () => Date = () => new Date(),
  byAdmin?: AdminBooking,
): Promise<BookingResult> {
  const { requestId, day, start, participants, contact } = request;

  const isOpenTo = (today: string) => canBeBooked(day, today, byAdmin !== undefined);

  // A day outside the window cannot be booked: it must not wait for, or hold up, the other bookings.
  // The same request may have made its booking when the day was still inside.
  if (!isOpenTo(museumTime(clock()).day)) {
    const made = await madeBookings.findByRequestId(requestId);
    if (made) {
      return alreadyMade(made, byAdmin);
    }
    throw new SlotNotAvailable();
  }

  return inTransaction(async (stores) => {
    // Before any check: the slot or the prices may have changed since the booking was made.
    const made = await stores.bookings.findByRequestId(requestId);
    if (made) {
      return alreadyMade(made, byAdmin);
    }

    const { lines, guide, total } = await checkVisit(stores, request, {
      price: (prices) => priceBooking(participants, prices),
      clock,
      byAdmin,
    });

    const language = request.language ?? null;
    const code = newBookingCode();
    await stores.bookings.create({
      requestId,
      day,
      start,
      language,
      guideId: guide?.id ?? null,
      contact,
      lines,
      total,
      status: 'confirmed',
      paymentStatus: 'paid',
      code,
    });
    const guideName = guide?.firstName ?? null;
    return { created: true, booking: summaryOf({ day, start, language, lines, total, guideName, code }) };
  });
}
