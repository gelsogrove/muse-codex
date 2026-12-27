import type { BookedVisit, Contact } from '../domain/bookings';
import type { Language, Slot } from '../domain/guides';
import type { BookingLine } from '../domain/pricing';

export interface NewBooking extends Slot {
  requestId: string;
  /** Null without a guide, like the guide. */
  language: Language | null;
  guideId: number | null;
  contact: Contact;
  lines: BookingLine[];
  total: number;
  status: 'confirmed' | 'cancelled';
  paymentStatus: 'paid';
  code: string;
}

export interface SavedBooking extends Slot {
  language: Language | null;
  lines: BookingLine[];
  total: number;
  /** The first name only. */
  guideName: string | null;
  code: string;
  cancelled?: boolean;
}

export interface BookingStore {
  findByRequestId(requestId: string): Promise<SavedBooking | undefined>;
  /**
   * What the confirmed bookings between the two days, both included, take: per slot, one item per guide and
   * one for all the visits without a guide.
   */
  findConfirmed(from: string, to: string): Promise<BookedVisit[]>;
  create(booking: NewBooking): Promise<void>;
}
