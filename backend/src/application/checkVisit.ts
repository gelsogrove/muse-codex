import type { Admin } from '../domain/access';
import {
  type BookedVisit,
  countParticipants,
  freeGuides,
  GroupSizeOutOfLimits,
  GuideNotAvailable,
  NotEnoughSeats,
  seatsLeft,
  SlotNotAvailable,
  startsStillToCome,
  TotalChanged,
  withoutBooking,
} from '../domain/bookings';
import { checkGroupSize } from '../domain/groupLimits';
import type { Guide, Language, Slot } from '../domain/guides';
import { canBeBooked, museumTime } from '../domain/museumTime';
import { type BookingLine, bookingTotal, type Participants, type PriceList } from '../domain/pricing';
import type { Stores } from '../ports/inTransaction';

/** A guide is asked for with the language of the visit, or not at all. */
export type GuideChoice = { guideId: number; language: Language } | { guideId?: undefined; language?: undefined };

export type VisitRequest = Slot &
  GuideChoice & {
    participants: Participants;
    /** The total seen on the screen, only compared with the one of the server. */
    total: number;
  };

/** What only an administrator can do. An `Admin` cannot be made up: the public requests never have one. */
export interface AdminBooking {
  admin: Admin;
  /** The group outside the limits has been confirmed. */
  sizeConfirmed: boolean;
}

export interface VisitRules {
  /** The lines of the group: a new booking takes the current prices, a saved one keeps its own. */
  price: (prices: PriceList) => BookingLine[];
  clock: () => Date;
  byAdmin?: AdminBooking;
  /** What the booking being changed takes now: it is not counted against itself. */
  own?: BookedVisit;
}

/**
 * Whether the visit can be booked as asked: the slot, the seats, the guide, the group and the total.
 * Inside a transaction only, so that nothing changes before the booking is saved.
 */
export async function checkVisit(
  { bookings, calendar, guides, pricesAndLimits }: Stores,
  request: VisitRequest,
  { price, clock, byAdmin, own }: VisitRules,
): Promise<{ lines: BookingLine[]; guide: Guide | undefined; total: number }> {
  const { day, start, participants } = request;

  // One after the other: a transaction has one connection, which runs one query at a time.
  const { prices, groupLimits, maxSimultaneousVisits, slotCapacity } = await pricesAndLimits.get();
  // The minimum is asked only of a group that takes a guide.
  const limits = request.guideId === undefined ? { min: 1, max: groupLimits.max } : groupLimits;
  // Before the seats: asking for a huge group must not tell how full a slot is.
  if (!byAdmin && checkGroupSize(participants, limits)) {
    throw new GroupSizeOutOfLimits();
  }

  // Read now, after any wait for other bookings: the visit may have begun in the meantime.
  const now = museumTime(clock());
  if (!canBeBooked(day, now.day, byAdmin !== undefined)) {
    throw new SlotNotAvailable();
  }
  const settings = await calendar.getSettings();
  const [choice] = await calendar.findDays(day, day);
  if (!startsStillToCome(day, now, settings, choice?.open).includes(start)) {
    throw new SlotNotAvailable();
  }

  const lines = price(prices);
  const confirmed = await bookings.findConfirmed(day, day);
  const booked = own ? withoutBooking(confirmed, own) : confirmed;
  // Written as a positive check, so a number of people that is not a number is rejected too.
  const fits = countParticipants(lines) <= seatsLeft({ day, start }, booked, slotCapacity);
  if (!fits) {
    throw new NotEnoughSeats();
  }
  // After the seats: the administrator is not asked to confirm a group that would then be refused.
  if (byAdmin && checkGroupSize(participants, limits, byAdmin.sizeConfirmed)) {
    throw new GroupSizeOutOfLimits();
  }

  let guide: Guide | undefined;
  if (request.guideId !== undefined) {
    const allGuides = await guides.findAll();
    const free = freeGuides({ day, start }, request.language, allGuides, booked, maxSimultaneousVisits);
    guide = free.find(({ id }) => id === request.guideId);
    if (!guide) {
      throw new GuideNotAvailable();
    }
  }

  const total = bookingTotal(lines, guide !== undefined);
  if (total !== request.total) {
    throw new TotalChanged();
  }
  return { lines, guide, total };
}
