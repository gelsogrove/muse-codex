// Checks of the format shared by the inputs of the API.
import { type Language, LANGUAGES } from '../../../domain/guides';

const NAME_MAX_LENGTH = 100;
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

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/** The database cannot store a NUL character or half of a surrogate pair. */
export function isName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= NAME_MAX_LENGTH &&
    !value.includes('\u0000') &&
    !/\p{Surrogate}/u.test(value)
  );
}

export function fieldsOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}
