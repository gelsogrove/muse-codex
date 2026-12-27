import type { Period, TimeRange } from '../../../api/calendar';
import { capitalize } from '../../../../../backend/src/shared/capitalize';

export { leadingBlanks } from '../../../month';

// Days and times are texts: they are never converted to the time zone of the browser.

const MISSING = '-';

function formatter(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('it-IT', { ...options, timeZone: 'UTC' });
}

const monthAndYear = formatter({ month: 'long', year: 'numeric' });
const fullDay = formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dayAndMonth = formatter({ day: 'numeric', month: 'long' });
const shortDayAndMonth = formatter({ day: 'numeric', month: 'short' });
const longMonth = formatter({ month: 'long' });
const weekday = formatter({ weekday: 'long' });

/** A leap year, so that 29 February exists for the yearly dates. */
const LEAP_YEAR = 2028;

/** The month of today, the only thing that depends on the time zone of the browser. */
export function currentMonth(today: Date): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(month: string, step: number): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + step, 1)).toISOString().slice(0, 7);
}

export function monthTitle(month: string): string {
  return capitalize(monthAndYear.format(new Date(`${month}-01`)));
}

/** `month` is 1-12. */
export function monthName(month: number): string {
  return longMonth.format(new Date(Date.UTC(LEAP_YEAR, month - 1, 1)));
}

export function daysInMonth(month: number): number {
  // Day 0 of the following month is the last day of this one.
  return new Date(Date.UTC(LEAP_YEAR, month, 0)).getUTCDate();
}

/** `day` is 0 (Sunday) to 6. */
export function weekdayName(day: number): string {
  // 2 January 2028 is a Sunday.
  return weekday.format(new Date(Date.UTC(LEAP_YEAR, 0, 2 + day)));
}

export function longDay(day: string): string {
  return fullDay.format(new Date(day));
}

/** Days in full, one after the other. */
export function listedDays(days: string[]): string {
  return days.map(longDay).join(', ');
}

function isYearlyDate(date: string): boolean {
  return /^\d{2}-\d{2}$/.test(date);
}

function yearlyDate(date: string, format: Intl.DateTimeFormat): string {
  return isYearlyDate(date) ? format.format(new Date(`${LEAP_YEAR}-${date}`)) : MISSING;
}

export function periodDates(startsOn: string, endsOn: string): string {
  return `${yearlyDate(startsOn, shortDayAndMonth)} - ${yearlyDate(endsOn, shortDayAndMonth)}`;
}

function timeText(time: string): string {
  return time ? time.replace(/^0/, '') : MISSING;
}

export function timeRange({ from, to }: TimeRange): string {
  return `${timeText(from)} - ${timeText(to)}`;
}

export function startsText(starts: string[]): string {
  const filled = starts.filter(Boolean).sort();
  return filled.length ? filled.map(timeText).join(', ') : MISSING;
}

export function closedDayText({
  closedWeekday,
  closedWeekdayExceptMonth,
}: Pick<Period, 'closedWeekday' | 'closedWeekdayExceptMonth'>): string {
  if (closedWeekday === null) {
    return MISSING;
  }
  const day = weekdayName(closedWeekday);
  if (closedWeekdayExceptMonth === null) {
    return day;
  }
  const month = monthName(closedWeekdayExceptMonth);
  return `${day}, non ${month.startsWith('a') ? 'ad' : 'a'} ${month}`;
}

export function closureName(closure: string): string {
  return closure === 'easter' ? 'Pasqua' : yearlyDate(closure, dayAndMonth);
}

/** Easter moves every year: it is kept where its earliest date falls, 22 March. */
function position(closure: string): string {
  return closure === 'easter' ? '03-22' : closure;
}

export function sortClosures(closures: string[]): string[] {
  return [...closures].sort((a, b) => position(a).localeCompare(position(b)));
}
