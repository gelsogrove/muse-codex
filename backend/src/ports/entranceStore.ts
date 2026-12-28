import type { Admission } from '../domain/entrance';
import type { BookingLine } from '../domain/pricing';
import type { GuideName } from './bookingReader';

/** A booking as the entrance reads it: of the contact, the name only. */
export interface EntranceBooking extends Admission {
  id: number;
  contactName: string;
  /** Read only to count the people: the tariffs never reach the operator. */
  lines: Pick<BookingLine, 'participants'>[];
  /** Null without a guide. */
  guide: GuideName | null;
}

export interface EntranceStore {
  findByCode(code: string): Promise<EntranceBooking | undefined>;
  /**
   * Records the entrance only if the booking is still confirmed, not entered yet and for the same visit, all at once:
   * of two calls together only one does. Tells whether this one did.
   */
  register(booking: Pick<EntranceBooking, 'id' | 'day' | 'start'>, at: Date): Promise<boolean>;
}
