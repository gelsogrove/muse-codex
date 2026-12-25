import {
  type BookingSummary,
  chooseGuide,
  type Contact,
  countParticipants,
  freeGuides,
  GroupSizeOutOfLimits,
  SlotNotAvailable,
  startsStillToCome,
  TotalChanged,
} from '../domain/bookings';
import { checkGroupSize } from '../domain/groupLimits';
import type { Language, Slot } from '../domain/guides';
import { bookableDays, museumTime } from '../domain/museumTime';
import { bookingTotal, type Participants, priceBooking } from '../domain/pricing';
import type { BookingStore, SavedBooking } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';

export interface BookingRequest extends Slot {
  /** Chosen by the client: the same request sent again makes no second booking. */
  requestId: string;
  language: Language;
  participants: Participants;
  contact: Contact;
  /** The total the visitor has seen, only compared with the one of the server. */
  total: number;
}

export interface BookingResult {
  booking: BookingSummary;
  /** False when the same request had already made it. */
  created: boolean;
}

function summaryOf({ day, start, language, lines, total, guideName }: SavedBooking): BookingSummary {
  return { day, start, language, participants: countParticipants(lines), total, guideName };
}

function alreadyMade(saved: SavedBooking): BookingResult {
  return { created: false, booking: summaryOf(saved) };
}

/** Public: a visitor books a visit and pays it, with a simulated payment. */
export async function createBooking(
  inTransaction: InTransaction,
  /** Reads outside the transaction. */
  madeBookings: BookingStore,
  request: BookingRequest,
  clock: () => Date = () => new Date(),
): Promise<BookingResult> {
  const { requestId, day, start, language, participants, contact } = request;

  // A day outside the window cannot be booked: it must not wait for, or hold up, the other bookings.
  // The same request may have made its booking when the day was still inside.
  if (!bookableDays(museumTime(clock()).day).includes(day)) {
    const made = await madeBookings.findByRequestId(requestId);
    if (made) {
      return alreadyMade(made);
    }
    throw new SlotNotAvailable();
  }

  return inTransaction(async ({ bookings, calendar, guides, pricesAndLimits }) => {
    // Before any check: the slot or the prices may have changed since the booking was made.
    const made = await bookings.findByRequestId(requestId);
    if (made) {
      return alreadyMade(made);
    }

    // One after the other: a transaction has one connection, which runs one query at a time.
    const { prices, groupLimits, maxSimultaneousVisits } = await pricesAndLimits.get();
    if (checkGroupSize(participants, groupLimits)) {
      throw new GroupSizeOutOfLimits();
    }

    // Read now, after any wait for other bookings: the visit may have begun in the meantime.
    const now = museumTime(clock());
    if (!bookableDays(now.day).includes(day)) {
      throw new SlotNotAvailable();
    }
    const settings = await calendar.getSettings();
    const [choice] = await calendar.findDays(day, day);
    if (!startsStillToCome(day, now, settings, choice?.open).includes(start)) {
      throw new SlotNotAvailable();
    }

    const allGuides = await guides.findAll();
    const booked = await bookings.findConfirmed(day, day);
    const guide = chooseGuide(freeGuides({ day, start }, language, allGuides, booked, maxSimultaneousVisits));
    if (!guide) {
      throw new SlotNotAvailable();
    }

    const lines = priceBooking(participants, prices);
    const total = bookingTotal(lines);
    if (total !== request.total) {
      throw new TotalChanged();
    }

    await bookings.create({
      requestId,
      day,
      start,
      language,
      guideId: guide.id,
      contact,
      lines,
      total,
      status: 'confirmed',
      paymentStatus: 'paid',
    });
    return { created: true, booking: summaryOf({ day, start, language, lines, total, guideName: guide.firstName }) };
  });
}
