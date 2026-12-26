import { type CalendarSettings, slotsOn } from './calendar';
import { canLead, type Guide, type Language, LANGUAGES, type Slot } from './guides';
import type { BookingLine } from './pricing';

/** What a confirmed booking takes: a guide, and a place among the visits of its slot. */
export interface BookedVisit extends Slot {
  guideId: number;
}

export interface Contact {
  name: string;
  email: string;
  phone: string;
}

/** What the visitor gets back: nothing about the contact, only the first name of the guide. */
export interface BookingSummary extends Slot {
  /** Null without a guide, like the name. */
  language: Language | null;
  participants: number;
  /** Euro cents. */
  total: number;
  guideName: string | null;
  /** The content of the QR code. */
  code: string;
}

export class SlotNotAvailable extends Error {}
export class BookingNotFound extends Error {}
/** The guide asked for cannot take the group: the reason is not told. */
export class GuideNotAvailable extends Error {}
export class TotalChanged extends Error {}
export class GroupSizeOutOfLimits extends Error {}

/** The starts of the visits of a day that have not begun; none if the museum is closed. */
export function startsStillToCome(
  day: string,
  now: { day: string; time: string },
  settings: CalendarSettings,
  open?: boolean,
): string[] {
  // A visit that starts in this very minute has begun.
  return slotsOn(day, settings, open).filter((start) => day !== now.day || start > now.time);
}

/** The guides who can take one more group in the slot: none once the simultaneous visits are used up. */
export function freeGuides(
  slot: Slot,
  language: Language,
  guides: Guide[],
  booked: BookedVisit[],
  maxSimultaneousVisits: number | null,
): Guide[] {
  const inSlot = booked.filter(({ day, start }) => day === slot.day && start === slot.start);
  if (maxSimultaneousVisits !== null && inSlot.length >= maxSimultaneousVisits) {
    return [];
  }
  return guides.filter((guide) => canLead(guide, slot, language) && !inSlot.some(({ guideId }) => guideId === guide.id));
}

/** The free guides of a slot, one item per guide and language, by language and then number. */
export function freeGuidesByLanguage(
  slot: Slot,
  guides: Guide[],
  booked: BookedVisit[],
  maxSimultaneousVisits: number | null,
): { guide: Guide; language: Language }[] {
  return LANGUAGES.flatMap((language) =>
    freeGuides(slot, language, guides, booked, maxSimultaneousVisits)
      .sort((a, b) => a.id - b.id)
      .map((guide) => ({ guide, language })),
  );
}

export function countParticipants(lines: Pick<BookingLine, 'participants'>[]): number {
  return lines.reduce((total, { participants }) => total + participants, 0);
}
