import type { BookingRequest, GuideChoice } from '../../../application/createBooking';
import type { Contact } from '../../../domain/bookings';
import type { Language } from '../../../domain/guides';
import { type Participants, VISITOR_TARIFFS } from '../../../domain/pricing';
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

/** A whole number from 0 up; how big it can be is for the group limits to say. */
function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Only the tariffs of the visitors, and at least one person. */
function parseParticipants(value: unknown): Participants | undefined {
  if (Array.isArray(value)) {
    return undefined;
  }
  const entries = Object.entries(fieldsOf(value));
  const known = entries.every(([name, count]) => VISITOR_TARIFFS.some((tariff) => tariff === name) && isCount(count));
  return known && entries.some(([, count]) => count !== 0) ? Object.fromEntries(entries) : undefined;
}

function parseContact(value: unknown): Contact | undefined {
  const { name, email, phone } = fieldsOf(value);
  return isName(name) && isEmail(email) && isPhone(phone) ? { name, email, phone } : undefined;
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

/** Copies only the known fields: anything else, a confirmation or a price, has no effect. */
export function parseBookingRequest(body: unknown): VisitorBookingRequest | undefined {
  const fields = fieldsOf(body);
  const { requestId, day, start, total, pageLanguage } = fields;
  const guide = parseGuideChoice(fields.guideId, fields.language);
  const participants = parseParticipants(fields.participants);
  const contact = parseContact(fields.contact);
  if (
    typeof requestId !== 'string' ||
    !UUID_V4.test(requestId) ||
    !isDay(day) ||
    !isTime(start) ||
    !guide ||
    !participants ||
    !contact ||
    !isCount(total) ||
    !(pageLanguage === undefined || isLanguage(pageLanguage))
  ) {
    return undefined;
  }
  return { requestId, day, start, ...guide, participants, contact, total, pageLanguage };
}
