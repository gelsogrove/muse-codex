import type { Contact } from './bookings';
import type { Language } from './guides';
import { read, type Loaded } from './http';
import type { Tariff } from './tariffs';

/** The administration area knows the tariff of the schools too, which visitors do not see. */
export type AnyTariff = Tariff | 'school';

export interface GuideName {
  firstName: string;
  lastName: string;
}

/** A line of the list of a day: no more than what the row shows. */
export interface BookingRow {
  id: number;
  start: string;
  contactName: string;
  participants: number;
  /** Both null without a guide. */
  guide: GuideName | null;
  language: Language | null;
  /** Euro cents, like every amount. */
  total: number;
}

export interface Payment {
  status: 'paid';
  /** 'YYYY-MM-DD', null when it was not recorded. */
  paidOn: string | null;
  tickets: { tariff: AnyTariff; people: number; price: number; amount: number }[];
  /** Null without a guide. */
  guideFee: { people: number; price: number; amount: number } | null;
  total: number;
}

export interface BookingDetail {
  id: number;
  day: string;
  start: string;
  participants: number;
  contact: Contact;
  guide: GuideName | null;
  language: Language | null;
  code: string;
  payment: Payment;
}

const PATH = '/api/admin/bookings';

export function fetchBookings(day: string): Promise<Loaded<BookingRow[]>> {
  return read<BookingRow[]>(`${PATH}?day=${day}`, Array.isArray);
}

export function fetchBooking(id: number): Promise<Loaded<BookingDetail> | { status: 'not-found' }> {
  return read<BookingDetail, 'not-found'>(`${PATH}/${id}`, (body) => Array.isArray(body?.payment?.tickets), {
    404: 'not-found',
  });
}
