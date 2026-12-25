import type { CalendarSettings, Period, TimeRange } from '../../../domain/calendar';
import { fieldsOf, isDay, isIntegerBetween, isName, isTime } from './inputChecks';

// Only the format is checked here; whether the settings make sense is the domain's job.

// Years of four digits that do not start with 0, as for the days.
const MONTH = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;

export function isMonth(value: unknown): value is string {
  return typeof value === 'string' && MONTH.test(value);
}

/** 'MM-DD', 29 February included: checked in a leap year. */
function isYearlyDate(value: unknown): value is string {
  return typeof value === 'string' && isDay(`2028-${value}`);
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
