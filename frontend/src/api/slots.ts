import { LANGUAGES } from '../../../backend/src/shared/translate';
import type { Language } from './guides';
import { read } from './http';

/** A guide free at one time, once for each language spoken. */
export interface SlotGuide {
  id: number;
  /** First name only. */
  name: string;
  language: Language;
}

export interface BookableSlot {
  start: string;
  /** Empty when the visit can be booked without a guide only. */
  guides: SlotGuide[];
  /** Sent only when fewer than the largest group. */
  seatsLeft?: number;
}

export interface BookableDay {
  day: string;
  slots: BookableSlot[];
}

export type BookableDays = { status: 'ok'; data: BookableDay[] } | { status: 'unavailable' };

const isGuide = (guide: SlotGuide) =>
  Number.isInteger(guide?.id) && typeof guide.name === 'string' && LANGUAGES.includes(guide.language);

const isSlot = (slot: BookableSlot) =>
  typeof slot?.start === 'string' &&
  Array.isArray(slot.guides) &&
  slot.guides.every(isGuide) &&
  (slot.seatsLeft === undefined || Number.isInteger(slot.seatsLeft));

/** Every day of the booking window, with the times that can be booked. */
export async function fetchSlots(): Promise<BookableDays> {
  const result = await read<BookableDay[]>(
    '/api/slots',
    (days) =>
      Array.isArray(days) &&
      days.length > 0 &&
      days.every((item) => typeof item?.day === 'string' && Array.isArray(item.slots) && item.slots.every(isSlot)),
  );
  // The visitors have no session that can expire: every failure is the same to them.
  return result.status === 'ok' ? result : { status: 'unavailable' };
}
