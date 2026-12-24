import type { CalendarSettings, Period, TimeRange } from '../../../domain/calendar';

// Only the format is checked here; whether the settings make sense is the domain's job.

const NAME_MAX_LENGTH = 100;
// Years of four digits that do not start with 0: PostgreSQL has no year zero.
const MONTH = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
const DAY = /^[1-9]\d{3}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isMonth(value: unknown): value is string {
  return typeof value === 'string' && MONTH.test(value);
}

export function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY.test(value)) {
    return false;
  }
  // A day that does not exist, such as 30 February, is invalid or moves to the next month.
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** 'MM-DD', 29 February included: checked in a leap year. */
function isYearlyDate(value: unknown): value is string {
  return typeof value === 'string' && isDay(`2028-${value}`);
}

function isTime(value: unknown): value is string {
  return typeof value === 'string' && TIME.test(value);
}

function isIntegerBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** The database cannot store a NUL character or half of a surrogate pair. */
function isName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= NAME_MAX_LENGTH &&
    !value.includes('\u0000') &&
    !/\p{Surrogate}/u.test(value)
  );
}

function fieldsOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function parseTimeRange(value: unknown): TimeRange | undefined {
  const { from, to } = fieldsOf(value);
  return isTime(from) && isTime(to) ? { from, to } : undefined;
}

/** Copies only the known fields, so that nothing else is stored. */
function parsePeriod(value: unknown): Period | undefined {
  const fields = fieldsOf(value);
  const { name, startsOn, endsOn, holidaysOnly, slotStarts, closedWeekday, closedWeekdayExceptMonth } = fields;
  const morning = parseTimeRange(fields.morning);
  const afternoon = parseTimeRange(fields.afternoon);
  if (
    !isName(name) ||
    !isYearlyDate(startsOn) ||
    !isYearlyDate(endsOn) ||
    typeof holidaysOnly !== 'boolean' ||
    !morning ||
    !afternoon ||
    !Array.isArray(slotStarts) ||
    slotStarts.length === 0 ||
    !slotStarts.every(isTime) ||
    !(closedWeekday === null || isIntegerBetween(closedWeekday, 0, 6)) ||
    !(closedWeekdayExceptMonth === null || isIntegerBetween(closedWeekdayExceptMonth, 1, 12))
  ) {
    return undefined;
  }
  return {
    name,
    startsOn,
    endsOn,
    holidaysOnly,
    morning,
    afternoon,
    slotStarts,
    closedWeekday,
    closedWeekdayExceptMonth,
  };
}

export function parseCalendarSettings(body: unknown): CalendarSettings | undefined {
  const { periods, specialClosures } = fieldsOf(body);
  if (!Array.isArray(periods) || !Array.isArray(specialClosures)) {
    return undefined;
  }
  const parsed = periods.map(parsePeriod).filter((period) => period !== undefined);
  const validClosures =
    specialClosures.every((closure) => closure === 'easter' || isYearlyDate(closure)) &&
    new Set(specialClosures).size === specialClosures.length;
  return parsed.length === periods.length && validClosures ? { periods: parsed, specialClosures } : undefined;
}

export function parseOpen(body: unknown): boolean | undefined {
  const { open } = fieldsOf(body);
  return typeof open === 'boolean' ? open : undefined;
}
