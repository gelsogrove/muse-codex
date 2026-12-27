import { type CalendarSettings, slotsOn } from './calendar';
import { canLead, type Guide, type Language, LANGUAGES, type Slot } from './guides';
import type { BookingLine } from './pricing';

/**
 * Seats taken in a slot: those of the confirmed booking of a guide, one per guide and slot, or those of all
 * the bookings without a guide together.
 */
export interface BookedVisit extends Slot {
  /** Null without a guide. */
  guideId: number | null;
  people: number;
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
export class NotEnoughSeats extends Error {}
export class VisitAlreadyStarted extends Error {}
export class BookingCancelled extends Error {}
/** A change of the calendar would leave booked visits out: the days of those visits. */
export class DaysWithBookings extends Error {
  /** Told to the client with the code of the error. */
  readonly details: { days: string[] };

  constructor(days: string[]) {
    super();
    this.details = { days };
  }
}

/** The starts of the visits of a day that have not begun; none if the museum is closed. */
export function startsStillToCome(
  day: string,
  now: { day: string; time: string },
  settings: CalendarSettings,
  open?: boolean,
): string[] {
  return slotsOn(day, settings, open).filter((start) => day !== now.day || !hasStarted({ day, start }, now));
}

/** What tells the visits of the days: the settings and the days opened or closed by hand. */
export interface OfferedCalendar {
  settings: CalendarSettings;
  chosen: ReadonlyMap<string, boolean>;
}

/**
 * The days, in order, of the visits offered before a change of the calendar and not after it: a visit that was
 * not offered before either does not count.
 */
export function daysLeftOut(visits: Slot[], before: OfferedCalendar, after: OfferedCalendar): string[] {
  const offers = ({ settings, chosen }: OfferedCalendar, { day, start }: Slot) =>
    slotsOn(day, settings, chosen.get(day)).includes(start);
  const left = visits.filter((visit) => offers(before, visit) && !offers(after, visit));
  return [...new Set(left.map(({ day }) => day))].sort();
}

/** A visit that starts in this very minute has begun. */
export function hasStarted({ day, start }: Slot, now: { day: string; time: string }): boolean {
  return day < now.day || (day === now.day && start <= now.time);
}

function visitsOf<Visit extends Slot>({ day, start }: Slot, booked: Visit[]): Visit[] {
  return booked.filter((visit) => visit.day === day && visit.start === start);
}

/** The people who still fit in the slot: none, never less, when the capacity has been lowered below the booked. */
export function seatsLeft(slot: Slot, booked: BookedVisit[], slotCapacity: number): number {
  return Math.max(0, slotCapacity - visitsOf(slot, booked).reduce((total, { people }) => total + people, 0));
}

/** What the other bookings take: what one booking takes in its slot, with its guide or without one, is left out. */
export function withoutBooking(booked: BookedVisit[], own: BookedVisit): BookedVisit[] {
  return booked.flatMap((visit) => {
    if (visit.day !== own.day || visit.start !== own.start || visit.guideId !== own.guideId) {
      return [visit];
    }
    const people = visit.people - own.people;
    return people > 0 ? [{ ...visit, people }] : [];
  });
}

/** The guides who can take one more group in the slot: none once the simultaneous visits are used up. */
export function freeGuides(
  slot: Slot,
  language: Language,
  guides: Guide[],
  booked: Omit<BookedVisit, 'people'>[],
  maxSimultaneousVisits: number | null,
): Guide[] {
  // Only the visits with a guide count among the simultaneous ones.
  const inSlot = visitsOf(slot, booked).filter(({ guideId }) => guideId !== null);
  if (maxSimultaneousVisits !== null && inSlot.length >= maxSimultaneousVisits) {
    return [];
  }
  return guides.filter((guide) => canLead(guide, slot, language) && !inSlot.some(({ guideId }) => guideId === guide.id));
}

/** The free guides of a slot, one item per guide and language, by language and then number. */
export function freeGuidesByLanguage(
  slot: Slot,
  guides: Guide[],
  booked: Omit<BookedVisit, 'people'>[],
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
