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
}

export interface Booking {
  day: string;
  start: string;
  /** Null without a guide, like the name of the guide. */
  language: Language | null;
  participants: number;
  total: number;
  guideName: string | null;
}

const REFUSALS = ['SLOT_NOT_AVAILABLE', 'GUIDE_NOT_AVAILABLE', 'TOTAL_CHANGED', 'GROUP_SIZE_OUT_OF_LIMITS'] as const;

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
    const body = (await response.json()) as Booking & { code?: string };
    if (response.ok) {
      return typeof body.day === 'string'
        ? { status: 'ok', booking: body, alreadyMade: response.status === 200 }
        : { status: 'unknown' };
    }
    return { status: REFUSALS.find((code) => code === body.code) ?? 'rejected' };
  } catch {
    return { status: 'unknown' };
  }
}
