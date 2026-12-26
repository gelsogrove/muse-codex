import { newBookingCode } from '../domain/bookingCode';
import {
  type BookingSummary,
  type Contact,
  countParticipants,
  freeGuides,
  GroupSizeOutOfLimits,
  GuideNotAvailable,
  SlotNotAvailable,
  startsStillToCome,
  TotalChanged,
} from '../domain/bookings';
import { checkGroupSize } from '../domain/groupLimits';
import type { Guide, Language, Slot } from '../domain/guides';
import { bookableDays, museumTime } from '../domain/museumTime';
import { bookingTotal, type Participants, priceBooking } from '../domain/pricing';
import type { BookingStore, SavedBooking } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';

/** A guide is asked for with the language of the visit, or not at all. */
export type GuideChoice = { guideId: number; language: Language } | { guideId?: undefined; language?: undefined };

export type BookingRequest = Slot &
  GuideChoice & {
    /** Chosen by the client: the same request sent again makes no second booking. */
    requestId: string;
    participants: Participants;
    contact: Contact;
    /** The total the visitor has seen, only compared with the one of the server. */
    total: number;
  };

export interface BookingResult {
  booking: BookingSummary;
  /** False when the same request had already made it. */
  created: boolean;
}

function summaryOf({ day, start, language, lines, total, guideName, code }: SavedBooking): BookingSummary {
  return { day, start, language, participants: countParticipants(lines), total, guideName, code };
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
  const { requestId, day, start, participants, contact } = request;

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
    // The minimum is asked only of a group that takes a guide.
    const limits = request.guideId === undefined ? { min: 1, max: groupLimits.max } : groupLimits;
    if (checkGroupSize(participants, limits)) {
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

    let guide: Guide | undefined;
    if (request.guideId !== undefined) {
      const allGuides = await guides.findAll();
      const booked = await bookings.findConfirmed(day, day);
      const free = freeGuides({ day, start }, request.language, allGuides, booked, maxSimultaneousVisits);
      guide = free.find(({ id }) => id === request.guideId);
      if (!guide) {
        throw new GuideNotAvailable();
      }
    }

    const lines = priceBooking(participants, prices);
    const total = bookingTotal(lines, guide !== undefined);
    if (total !== request.total) {
      throw new TotalChanged();
    }

    const language = request.language ?? null;
    const code = newBookingCode();
    await bookings.create({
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
