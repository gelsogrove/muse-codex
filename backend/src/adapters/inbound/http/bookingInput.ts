import type { BookingRequest } from '../../../application/createBooking';
import type { Contact } from '../../../domain/bookings';
import { type Participants, TARIFFS } from '../../../domain/pricing';
import { fieldsOf, isDay, isEmail, isLanguage, isName, isPhone, isTime } from './inputChecks';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** A whole number from 0 up; how big it can be is for the group limits to say. */
function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Only known tariffs, and at least one person. */
function parseParticipants(value: unknown): Participants | undefined {
  if (Array.isArray(value)) {
    return undefined;
  }
  const entries = Object.entries(fieldsOf(value));
  const known = entries.every(([name, count]) => TARIFFS.some((tariff) => tariff === name) && isCount(count));
  return known && entries.some(([, count]) => count !== 0) ? Object.fromEntries(entries) : undefined;
}

function parseContact(value: unknown): Contact | undefined {
  const { name, email, phone } = fieldsOf(value);
  return isName(name) && isEmail(email) && isPhone(phone) ? { name, email, phone } : undefined;
}

/** Copies only the known fields: anything else, a confirmation or a price, has no effect. */
export function parseBookingRequest(body: unknown): BookingRequest | undefined {
  const fields = fieldsOf(body);
  const { requestId, day, start, language, total } = fields;
  const participants = parseParticipants(fields.participants);
  const contact = parseContact(fields.contact);
  if (
    typeof requestId !== 'string' ||
    !UUID_V4.test(requestId) ||
    !isDay(day) ||
    !isTime(start) ||
    !isLanguage(language) ||
    !participants ||
    !contact ||
    !isCount(total)
  ) {
    return undefined;
  }
  return { requestId, day, start, language, participants, contact, total };
}
