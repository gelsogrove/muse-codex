import type { Contact } from '../domain/bookings';
import type { Language, Slot } from '../domain/guides';
import type { BookingLine } from '../domain/pricing';

export interface GuideName {
  firstName: string;
  lastName: string;
}

interface ReadVisit {
  id: number;
  start: string;
  /** Null without a guide, like the guide. */
  language: Language | null;
  guide: GuideName | null;
  lines: BookingLine[];
  total: number;
  cancelled?: boolean;
}

/** A row of the list of a day: of the contact, the name only. */
export interface BookingRow extends ReadVisit {
  contactName: string;
  /** The entrance of the group has been registered. */
  entered?: boolean;
}

export interface BookingDetail extends ReadVisit, Slot {
  /** With its number: two guides can have the same name. */
  guide: (GuideName & { id: number }) | null;
  contact: Contact;
  code: string;
  /** 'YYYY-MM-DD' in the time of Rossano; null if it was not recorded. */
  paidOn: string | null;
}

/**
 * What only the administrator reads. Apart from BookingStore, so that the public use cases cannot reach
 * the contacts. It reads cancelled bookings too, marked as such.
 */
export interface BookingReader {
  /** The cancelled ones last; then by time, then by the order they were made in. */
  findByDay(day: string): Promise<BookingRow[]>;
  findById(id: number): Promise<BookingDetail | undefined>;
  /** The number of the booking a request has made, whatever its status. */
  findIdByRequestId(requestId: string): Promise<number | undefined>;
}
