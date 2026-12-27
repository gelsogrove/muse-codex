import type { Language } from './guides';
import { send } from './http';
import type { Tariff } from './tariffs';

export interface Contact {
  name: string;
  email: string;
  phone: string;
}

export interface BookingRequest {
  /** The same request sent again does not make a second booking. */
  requestId: string;
  day: string;
  start: string;
  /** Guide and language of the visit, both or neither: the guide is optional. */
  guideId?: number;
  language?: Language;
  participants: Partial<Record<Tariff, number>>;
  contact: Contact;
  /** The total the visitor has seen, in cents. */
  total: number;
  /** The language of the confirmation email. Not part of what is booked. */
  pageLanguage?: Language;
}

export interface Booking {
  day: string;
  start: string;
  /** Null without a guide, like the name of the guide. */
  language: Language | null;
  participants: number;
  total: number;
  guideName: string | null;
  /** What the visitor shows at the entrance. */
  code: string;
}

const REFUSALS = [
  'SLOT_NOT_AVAILABLE',
  'NOT_ENOUGH_SEATS',
  'GUIDE_NOT_AVAILABLE',
  'TOTAL_CHANGED',
  'BOOKING_CANCELLED',
  'GROUP_SIZE_OUT_OF_LIMITS',
] as const;

// The format of the server: without I, L, O and U, easy to mistake or to make rude words with.
const CODE = /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){2}$/;

export type Refusal = (typeof REFUSALS)[number] | 'rejected' | 'unknown';

/** 'unknown': the booking may have been made. */
export type BookingAnswer<T> = { status: 'ok'; body: T; alreadyMade: boolean } | { status: Refusal };

/** What the answer to a request of booking says about whether the booking exists. */
export async function readBookingAnswer<T>(response: Response, isMade: (body: T) => boolean): Promise<BookingAnswer<T>> {
  // Only these say that no booking exists with this id.
  if (!response.ok && response.status !== 400 && response.status !== 409) {
    return { status: 'unknown' };
  }
  // A refusal has its reason in 'code', a booking what was made.
  const body = (await response.json()) as T & { code?: string };
  if (response.ok) {
    return isMade(body) ? { status: 'ok', body, alreadyMade: response.status === 200 } : { status: 'unknown' };
  }
  return { status: REFUSALS.find((code) => code === body.code) ?? 'rejected' };
}

export type BookingResult =
  /** 'alreadyMade': made by an earlier request with the same id, maybe with other data. */
  | { status: 'ok'; booking: Booking; alreadyMade: boolean }
  | { status: Refusal };

export async function createBooking(request: BookingRequest): Promise<BookingResult> {
  try {
    const answer = await readBookingAnswer<Booking>(
      await send('POST', '/api/bookings', request),
      (body) => typeof body.day === 'string' && CODE.test(body.code),
    );
    return answer.status === 'ok' ? { status: 'ok', booking: answer.body, alreadyMade: answer.alreadyMade } : answer;
  } catch {
    return { status: 'unknown' };
  }
}
