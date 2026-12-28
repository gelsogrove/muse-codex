import { type BookingRequest, type Contact, readBookingAnswer, type Refusal } from './bookings';
import type { Language } from './guides';
import { failureOf, read, save, send, type Failure, type Loaded } from './http';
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
  cancelled?: true;
  /** The entrance of the group has been registered. */
  entered?: true;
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
  /** With the id: two guides can have the same name. */
  guide: (GuideName & { id: number }) | null;
  language: Language | null;
  code: string;
  payment: Payment;
  cancelled?: true;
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

/** 'started': the visit has begun. 'unavailable': the booking may have been cancelled anyway. */
export type CancelResult = 'ok' | 'not-found' | 'started' | Failure;

export function cancelBooking(id: number): Promise<CancelResult> {
  return save<'not-found' | 'started'>(
    `${PATH}/${id}/status`,
    { status: 'cancelled' },
    { BOOKING_NOT_FOUND: 'not-found', VISIT_ALREADY_STARTED: 'started' },
  );
}

export interface OptionGuide extends GuideName {
  id: number;
  language: Language;
}

/** What can be booked on one day. */
export interface BookingOptions {
  /**
   * A guide free at a time, once for each language spoken. No time for a day closed or past.
   * A full time stays in the list, with no seats left.
   */
  slots: { start: string; guides: OptionGuide[]; seatsLeft: number }[];
  tariffs: { tariff: AnyTariff; ticketPrice: number; guideFee: number }[];
  groupLimits: { min: number; max: number };
}

export interface AdminBookingRequest extends Omit<BookingRequest, 'participants' | 'pageLanguage'> {
  participants: Partial<Record<AnyTariff, number>>;
  /** Only after the administrator has said to save a group outside the limits. */
  confirmed?: true;
}

export type AdminBookingResult =
  /** 'alreadyMade': made by an earlier request with the same id, maybe with other data. */
  { status: 'ok'; id: number; alreadyMade: boolean } | { status: Refusal | 'expired' };

/**
 * With the booking being changed, its people and guide are not counted as taken and the prices are those
 * fixed when it was made.
 */
export function fetchBookingOptions(day: string, booking?: number): Promise<Loaded<BookingOptions>> {
  const leftOut = booking === undefined ? '' : `&booking=${booking}`;
  return read<BookingOptions>(
    `/api/admin/booking-options?day=${day}${leftOut}`,
    (body) =>
      Array.isArray(body?.slots) &&
      body.slots.every((slot) => Number.isInteger(slot?.seatsLeft)) &&
      Array.isArray(body.tariffs) &&
      typeof body.groupLimits?.max === 'number',
  );
}

export async function createAdminBooking(request: AdminBookingRequest): Promise<AdminBookingResult> {
  try {
    const response = await send('POST', PATH, request);
    if (failureOf(response.status) === 'expired') {
      return { status: 'expired' };
    }
    const answer = await readBookingAnswer<{ id: number }>(response, (body) => Number.isInteger(body.id));
    return answer.status === 'ok' ? { status: 'ok', id: answer.body.id, alreadyMade: answer.alreadyMade } : answer;
  } catch {
    return { status: 'unknown' };
  }
}

/** The whole booking as it becomes. The same request sent again gives the same result. */
export type AdminBookingChange = Omit<AdminBookingRequest, 'requestId'>;

/** 'unknown': the booking may have been changed. */
export type AdminBookingChangeResult = { status: 'ok' | 'cancelled' | 'not-found' | Refusal | 'expired' };

export async function changeAdminBooking(id: number, change: AdminBookingChange): Promise<AdminBookingChangeResult> {
  const status = await save<'cancelled' | 'not-found' | Refusal>(`${PATH}/${id}`, change, {
    INVALID_REQUEST: 'rejected',
    GROUP_SIZE_OUT_OF_LIMITS: 'GROUP_SIZE_OUT_OF_LIMITS',
    BOOKING_NOT_FOUND: 'not-found',
    BOOKING_CANCELLED: 'cancelled',
    SLOT_NOT_AVAILABLE: 'SLOT_NOT_AVAILABLE',
    NOT_ENOUGH_SEATS: 'NOT_ENOUGH_SEATS',
    GUIDE_NOT_AVAILABLE: 'GUIDE_NOT_AVAILABLE',
    TOTAL_CHANGED: 'TOTAL_CHANGED',
  });
  return { status: status === 'unavailable' ? 'unknown' : status };
}
