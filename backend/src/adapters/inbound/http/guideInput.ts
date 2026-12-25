import { type Absence, type AvailableStart, type GuideDetails, type Language, LANGUAGES } from '../../../domain/guides';
import { fieldsOf, isDay, isIntegerBetween, isName, isTime } from './inputChecks';

// 6-20 digits and spaces after an optional plus, at least one of them a digit.
const PHONE = /^(?=.*\d)\+?[\d ]{6,20}$/;
// The two sides cannot contain '@', so the match takes linear time.
const EMAIL = /^[^@\s\p{Cc}\p{Surrogate}]+@[^@\s\p{Cc}\p{Surrogate}]+$/u;
const EMAIL_MAX_LENGTH = 254;
// The largest number of an integer column.
const MAX_ID = 2_147_483_647;

/** The number of a guide, as written in the address. */
export function parseGuideId(value: string): number | undefined {
  return /^[1-9]\d{0,9}$/.test(value) && Number(value) <= MAX_ID ? Number(value) : undefined;
}

function isPhone(value: unknown): value is string {
  return typeof value === 'string' && (value === '' || PHONE.test(value));
}

function isEmail(value: unknown): value is string {
  return typeof value === 'string' && (value === '' || (value.length <= EMAIL_MAX_LENGTH && EMAIL.test(value)));
}

function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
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
    !isPhone(phone) ||
    !isEmail(email) ||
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

export function parseActive(body: unknown): boolean | undefined {
  const { active } = fieldsOf(body);
  return typeof active === 'boolean' ? active : undefined;
}
