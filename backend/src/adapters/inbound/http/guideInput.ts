import type { SeenReassignment } from '../../../domain/bookings';
import type { Absence, AvailableStart, GuideDetails } from '../../../domain/guides';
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

/** A contact of a guide can be left empty. */
function isEmptyOr(value: unknown, check: (value: unknown) => value is string): value is string {
  return value === '' || check(value);
}

function areDistinct(values: string[]): boolean {
  return new Set(values).size === values.length;
}

function parseAvailableStart(value: unknown): AvailableStart | undefined {
  const { weekday, start } = fieldsOf(value);
  return isIntegerBetween(weekday, 0, 6) && isTime(start) ? { weekday, start } : undefined;
}

function parseAbsence(value: unknown): Absence | undefined {
  const { from, to } = fieldsOf(value);
  return isDay(from) && isDay(to) && from <= to ? { from, to } : undefined;
}

/** Undefined if the value is not a list, or one of its items is refused. */
function parseList<Item>(value: unknown, parse: (item: unknown) => Item | undefined): Item[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const parsed = value.map(parse).filter((item) => item !== undefined);
  return parsed.length === value.length ? parsed : undefined;
}

/** Copies only the known fields: the state is never among them. */
export function parseGuideDetails(body: unknown): GuideDetails | undefined {
  const fields = fieldsOf(body);
  const { firstName, lastName, phone, email, languages } = fields;
  const availability = parseList(fields.availability, parseAvailableStart);
  const absences = parseList(fields.absences, parseAbsence);
  if (
    !isName(firstName) ||
    !isName(lastName) ||
    !isEmptyOr(phone, isPhone) ||
    !isEmptyOr(email, isEmail) ||
    !Array.isArray(languages) ||
    languages.length === 0 ||
    !languages.every(isLanguage) ||
    !areDistinct(languages) ||
    !availability ||
    !areDistinct(availability.map(({ weekday, start }) => `${weekday} ${start}`)) ||
    !absences
  ) {
    return undefined;
  }
  return { firstName, lastName, phone, email, languages, availability, absences };
}

function parseSeenReassignment(value: unknown): SeenReassignment | undefined {
  const { bookingId, day, start, guideId } = fieldsOf(value);
  return isIntegerBetween(bookingId, 1, MAX_ID) && isDay(day) && isTime(start) && isIntegerBetween(guideId, 1, MAX_ID)
    ? { bookingId, day, start, guideId }
    : undefined;
}

/** The moves of visits the administrator has seen and confirms: none when the field is absent. */
export function parseSeenReassignments(body: unknown): SeenReassignment[] | undefined {
  const { reassignments } = fieldsOf(body);
  return reassignments === undefined ? [] : parseList(reassignments, parseSeenReassignment);
}

export function parseActive(body: unknown): boolean | undefined {
  const { active } = fieldsOf(body);
  return typeof active === 'boolean' ? active : undefined;
}
