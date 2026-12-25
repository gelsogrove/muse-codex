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

/**
 * Runs the work with stores that see one consistent state, one transaction of this kind at a time:
 * either everything it writes stays, or nothing does.
 */
export type InTransaction = <T>(work: (stores: Stores) => Promise<T>) => Promise<T>;
