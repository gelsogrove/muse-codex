import type { BookingRequest, GuideChoice } from '../../../application/createBooking';
import type { Contact } from '../../../domain/bookings';
import type { Language } from '../../../domain/guides';
import { type Participants, type Tariff, TARIFFS, VISITOR_TARIFFS } from '../../../domain/pricing';
import {
  fieldsOf,
  isDay,
  isEmail,
  isIntegerBetween,
  isLanguage,
  isName,
  isPhone,
  isTime,
  MAX_ID,
} from './inputChecks';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// A technical limit, far from the integer column: the administrator can confirm a group of any size.
const MAX_PER_TARIFF = 999;

/** A whole number from 0 up; how big it can be is for the group limits to say. */
function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Only the tariffs allowed, and at least one person. */
function parseParticipants(value: unknown, tariffs: readonly Tariff[], max = Infinity): Participants | undefined {
  if (Array.isArray(value)) {
    return undefined;
  }
  const entries = Object.entries(fieldsOf(value));
  const known = entries.every(
    ([name, count]) => tariffs.some((tariff) => tariff === name) && isCount(count) && count <= max,
  );
  return known && entries.some(([, count]) => count !== 0) ? Object.fromEntries(entries) : undefined;
}

const isEmptyEmail = (value: unknown): value is '' => value === '';

function parseContact(value: unknown, emailOptional = false): Contact | undefined {
  const { name, email, phone } = fieldsOf(value);
  const isAddress = isEmail(email) || (emailOptional && isEmptyEmail(email));
  return isName(name) && isAddress && isPhone(phone) ? { name, email: email as string, phone } : undefined;
}

/** A guide and a language together, or neither: a null is not a way of leaving them out. */
function parseGuideChoice(guideId: unknown, language: unknown): GuideChoice | undefined {
  if (guideId === undefined && language === undefined) {
    return {};
  }
  return isIntegerBetween(guideId, 1, MAX_ID) && isLanguage(language) ? { guideId, language } : undefined;
}

/** The request of a visitor, with the language of the page, for the email, when it is told. */
export type VisitorBookingRequest = BookingRequest & { pageLanguage?: Language };

type BookingFields = Omit<BookingRequest, 'participants' | 'contact' | keyof GuideChoice> & GuideChoice;

/** What every booking asks, apart from who comes and who to call. */
function parseVisit(fields: Record<string, unknown>) {
  const { requestId, day, start, total } = fields;
  const guide = parseGuideChoice(fields.guideId, fields.language);
  if (typeof requestId !== 'string' || !UUID_V4.test(requestId) || !isDay(day) || !isTime(start) || !guide || !isCount(total)) {
    return undefined;
  }
  return { requestId, day, start, ...guide, total } as BookingFields;
}

/** Copies only the known fields: anything else, a confirmation or a price, has no effect. */
export function parseBookingRequest(body: unknown): VisitorBookingRequest | undefined {
  const fields = fieldsOf(body);
  const { pageLanguage } = fields;
  const visit = parseVisit(fields);
  const participants = parseParticipants(fields.participants, VISITOR_TARIFFS);
  const contact = parseContact(fields.contact);
  if (!visit || !participants || !contact || !(pageLanguage === undefined || isLanguage(pageLanguage))) {
    return undefined;
  }
  return { ...visit, participants, contact, pageLanguage };
}

/** Every tariff, the email can be empty, and only `true` confirms a group outside the limits. */
export function parseAdminBookingRequest(
  body: unknown,
): { booking: BookingRequest; sizeConfirmed: boolean } | undefined {
  const fields = fieldsOf(body);
  const visit = parseVisit(fields);
  const participants = parseParticipants(fields.participants, TARIFFS, MAX_PER_TARIFF);
  const contact = parseContact(fields.contact, true);
  if (!visit || !participants || !contact) {
    return undefined;
  }
  return { booking: { ...visit, participants, contact }, sizeConfirmed: fields.confirmed === true };
}
