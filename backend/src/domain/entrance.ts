import { BookingCancelled, BookingNotFound } from './bookings';
import { minutes, VISIT_MINUTES } from './calendar';
import type { Slot } from './guides';
import { museumTime } from './museumTime';

/** How early a group can get in. */
const EARLY_MINUTES = 30;

/** What tells whether a group can get in. */
export interface Admission extends Slot {
  cancelled: boolean;
  /** Null until the group gets in. */
  enteredAt: Date | null;
}

export class AlreadyEntered extends Error {
  /** Told to the client with the code of the error. */
  readonly details: { enteredOn: string; enteredAt: string };

  constructor(at: Date) {
    super();
    const { day, time } = museumTime(at);
    this.details = { enteredOn: day, enteredAt: time };
  }
}

/** The booking is for another visit: which one, so that the operator can tell the group. */
class OtherVisit extends Error {
  readonly details: Slot;

  constructor({ day, start }: Slot) {
    super();
    this.details = { day, start };
  }
}

export class OtherDay extends OtherVisit {}
export class OtherTime extends OtherVisit {}

/**
 * Throws the first reason why the group cannot get in now, in the time of the museum: from half an hour before the
 * visit to its last minute.
 */
export function checkAdmission<Booking extends Admission>(
  booking: Booking | undefined,
  now: { day: string; time: string },
): asserts booking is Booking {
  if (!booking) {
    throw new BookingNotFound();
  }
  if (booking.cancelled) {
    throw new BookingCancelled();
  }
  if (booking.enteredAt) {
    throw new AlreadyEntered(booking.enteredAt);
  }
  if (booking.day !== now.day) {
    throw new OtherDay(booking);
  }
  const early = minutes(booking.start) - minutes(now.time);
  if (early > EARLY_MINUTES || early <= -VISIT_MINUTES) {
    throw new OtherTime(booking);
  }
}
