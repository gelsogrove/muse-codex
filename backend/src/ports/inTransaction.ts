import type { BookingChanges, BookingEdits, BookingReassignments } from './bookingChanges';
import type { BookingStore } from './bookingStore';
import type { CalendarStore } from './calendarStore';
import type { GuideStore } from './guideStore';
import type { PricesAndLimitsStore } from './pricesAndLimitsStore';

export interface Stores {
  bookings: BookingStore;
  calendar: CalendarStore;
  guides: GuideStore;
  pricesAndLimits: PricesAndLimitsStore;
}

/** A transaction also changes saved bookings: nothing does it outside one. */
export interface ChangeStores extends Stores {
  changes: BookingChanges;
  edits: BookingEdits;
  reassignments: BookingReassignments;
}

/**
 * Runs the work with stores that see one consistent state, one transaction of this kind at a time:
 * either everything it writes stays, or nothing does.
 */
export type InTransaction<S extends Stores = Stores> = <T>(work: (stores: S) => Promise<T>) => Promise<T>;
