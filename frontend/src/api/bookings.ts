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

const REFUSALS = ['SLOT_NOT_AVAILABLE', 'GUIDE_NOT_AVAILABLE', 'TOTAL_CHANGED', 'GROUP_SIZE_OUT_OF_LIMITS'] as const;

// The format of the server: without I, L, O and U, easy to mistake or to make rude words with.
const CODE = /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){2}$/;

export type BookingResult =
  /** 'alreadyMade': made by an earlier request with the same id, maybe with other data. */
  | { status: 'ok'; booking: Booking; alreadyMade: boolean }
  /** 'unknown': the booking may have been made. */
  | { status: (typeof REFUSALS)[number] | 'rejected' | 'unknown' };

export async function createBooking(request: BookingRequest): Promise<BookingResult> {
  try {
    const response = await send('POST', '/api/bookings', request);
    // Only these say that no booking exists with this id.
    if (!response.ok && response.status !== 400 && response.status !== 409) {
      return { status: 'unknown' };
    }
    // A refusal has its reason in 'code', a booking the code to show.
    const body = (await response.json()) as Booking;
    if (response.ok) {
      return typeof body.day === 'string' && CODE.test(body.code)
        ? { status: 'ok', booking: body, alreadyMade: response.status === 200 }
        : { status: 'unknown' };
    }
    return { status: REFUSALS.find((code) => code === body.code) ?? 'rejected' };
  } catch {
    return { status: 'unknown' };
  }
}
