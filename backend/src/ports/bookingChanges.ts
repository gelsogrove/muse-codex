import type { Slot } from '../domain/guides';

/** What a change to a saved booking depends on: nothing of who booked. */
export interface StoredBooking extends Slot {
  cancelled: boolean;
}

/** What the administrator changes in a saved booking; a booking is never deleted. */
export interface BookingChanges {
  findById(id: number): Promise<StoredBooking | undefined>;
  cancel(id: number): Promise<void>;
}
