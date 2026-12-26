// Checks of the format shared by the inputs of the API.
import { type Language, LANGUAGES } from '../../../domain/guides';

const NAME_MAX_LENGTH = 100;
// 6-20 digits and spaces after an optional plus, at least one of them a digit.
const PHONE = /^(?=.*\d)\+?[\d ]{6,20}$/;
// The two sides cannot contain '@', so the match takes linear time.
const EMAIL = /^[^@\s\p{Cc}\p{Surrogate}]+@[^@\s\p{Cc}\p{Surrogate}]+$/u;
const EMAIL_MAX_LENGTH = 254;
// Years of four digits that do not start with 0: PostgreSQL has no year zero.
const DAY = /^[1-9]\d{3}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY.test(value)) {
    return false;
  }
  // A day that does not exist, such as 30 February, is invalid or moves to the next month.
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function isTime(value: unknown): value is string {
  return typeof value === 'string' && TIME.test(value);
}

export function isIntegerBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** The largest number of an integer column. */
export const MAX_ID = 2_147_483_647;

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

// Control characters, the NUL the database cannot store included; half of a surrogate pair, which it
// cannot store either; and the characters that change the direction of the text around them.
const UNFIT_FOR_A_NAME = /[\p{Cc}\p{Surrogate}\p{Bidi_Control}]/u;

export function isName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= NAME_MAX_LENGTH &&
    !UNFIT_FOR_A_NAME.test(value)
  );
}

export function isPhone(value: unknown): value is string {
  return typeof value === 'string' && PHONE.test(value);
}

export function isEmail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= EMAIL_MAX_LENGTH && EMAIL.test(value);
}

export function fieldsOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}
