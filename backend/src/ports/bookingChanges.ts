import type { Contact, GuidedVisit } from '../domain/bookings';
import type { Language, Slot } from '../domain/guides';
import type { BookingLine } from '../domain/pricing';

/** What a change to a saved booking depends on: nothing of who booked. */
export interface StoredBooking extends Slot {
  cancelled: boolean;
}

/** What the administrator changes in a saved booking; a booking is never deleted. */
export interface BookingChanges {
  findById(id: number): Promise<StoredBooking | undefined>;
  cancel(id: number): Promise<void>;
}

/** What the checks of an edit depend on: nothing of who booked. */
export interface EditableBooking extends StoredBooking {
  /** Null without a guide, like the language. */
  guideId: number | null;
  language: Language | null;
  lines: BookingLine[];
}

/** What an edit saves; code, request, status and payment stay. */
export interface BookingUpdate extends Slot {
  language: Language | null;
  guideId: number | null;
  contact: Contact;
  lines: BookingLine[];
  total: number;
}

export interface BookingEdits {
  findById(id: number): Promise<EditableBooking | undefined>;
  update(id: number, booking: BookingUpdate): Promise<void>;
}

/** Moving the visits of a guide to another one. */
export interface BookingReassignments {
  /** The confirmed bookings of the guide from that day on, included. */
  findByGuide(guideId: number, fromDay: string): Promise<GuidedVisit[]>;
  /** Changes only the guide. */
  setGuide(bookingId: number, guideId: number): Promise<void>;
}
