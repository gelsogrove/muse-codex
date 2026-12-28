import { easterSunday, isHoliday } from './holidays';

/** Days are 'YYYY-MM-DD', yearly dates 'MM-DD' and times 'HH:MM': compared as text, never converted to Date. */
export interface TimeRange {
  from: string;
  to: string;
}

export interface Period {
  name: string;
  /** Both included. A period can go over the new year. */
  startsOn: string;
  endsOn: string;
  holidaysOnly: boolean;
  morning: TimeRange;
  afternoon: TimeRange;
  slotStarts: string[];
  /** 0 is Sunday, 1 Monday; null means open all week. */
  closedWeekday: number | null;
  /** Month (1-12) in which the weekly closing day does not apply. */
  closedWeekdayExceptMonth: number | null;
}

export interface CalendarSettings {
  periods: Period[];
  /** Yearly closures: 'MM-DD', or 'easter'. */
  specialClosures: string[];
}

const MONDAY = 1;
const AUGUST = 8;

/** The museum timetable, valid until someone changes it. */
export const INITIAL_CALENDAR: CalendarSettings = {
  periods: [
    {
      name: 'Inverno',
      startsOn: '09-08',
      endsOn: '06-30',
      holidaysOnly: false,
      morning: { from: '09:30', to: '12:30' },
      afternoon: { from: '15:00', to: '18:00' },
      slotStarts: ['10:00', '11:30', '15:00'],
      closedWeekday: MONDAY,
      closedWeekdayExceptMonth: null,
    },
    {
      name: "Festivi d'inverno",
      startsOn: '09-08',
      endsOn: '06-30',
      holidaysOnly: true,
      morning: { from: '10:00', to: '12:00' },
      afternoon: { from: '16:00', to: '18:00' },
      slotStarts: ['10:00', '16:00'],
      closedWeekday: MONDAY,
      closedWeekdayExceptMonth: null,
    },
    {
      name: 'Estate',
      startsOn: '07-01',
      endsOn: '09-07',
      holidaysOnly: false,
      morning: { from: '09:30', to: '13:00' },
      afternoon: { from: '16:00', to: '20:00' },
      slotStarts: ['10:00', '11:30', '16:00', '17:30'],
      closedWeekday: MONDAY,
      closedWeekdayExceptMonth: AUGUST,
    },
  ],
  specialClosures: ['01-01', 'easter', '12-25'],
};

function contains({ startsOn, endsOn }: Period, monthDay: string): boolean {
  return startsOn <= endsOn
    ? monthDay >= startsOn && monthDay <= endsOn
    : monthDay >= startsOn || monthDay <= endsOn; // over the new year
}

/** On a holiday the period reserved to holidays wins, where there is one. */
function periodOf(day: string, { periods }: CalendarSettings): Period | undefined {
  const around = periods.filter((period) => contains(period, day.slice(5)));
  const forHolidays = isHoliday(day) ? around.find((period) => period.holidaysOnly) : undefined;
  return forHolidays ?? around.find((period) => !period.holidaysOnly);
}

function isClosedByRules(day: string, period: Period, { specialClosures }: CalendarSettings): boolean {
  const year = Number(day.slice(0, 4));
  const monthDay = day.slice(5);
  if (specialClosures.some((closure) => monthDay === (closure === 'easter' ? easterSunday(year) : closure))) {
    return true;
  }
  return (
    new Date(day).getUTCDay() === period.closedWeekday &&
    Number(monthDay.slice(0, 2)) !== period.closedWeekdayExceptMonth
  );
}

/**
 * The starting times of the visits of a day; none if the museum is closed.
 * `open` is the choice of the administrator for that day, which wins over the rules.
 */
export function slotsOn(day: string, settings: CalendarSettings, open?: boolean): string[] {
  const period = periodOf(day, settings);
  if (!period || !(open ?? !isClosedByRules(day, period, settings))) {
    return [];
  }
  return [...period.slotStarts].sort();
}

export class InvalidPeriods extends Error {}
export class InvalidOpeningHours extends Error {}

export const VISIT_MINUTES = 60;

/** Every month and day, 29 February included. */
const DAYS_OF_THE_YEAR = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].flatMap((length, month) =>
  Array.from({ length }, (_, day) => `${String(month + 1).padStart(2, '0')}-${String(day + 1).padStart(2, '0')}`),
);

function coversTheYear(periods: Period[]): boolean {
  return DAYS_OF_THE_YEAR.every((monthDay) => {
    const around = periods.filter((period) => contains(period, monthDay));
    const forHolidays = around.filter((period) => period.holidaysOnly).length;
    return around.length - forHolidays === 1 && forHolidays <= 1;
  });
}

/** The minutes from midnight of an 'HH:MM' time. */
export function minutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

/** Times in order, every visit inside the morning or the afternoon, and no two visits at once. */
function hasValidHours({ morning, afternoon, slotStarts }: Period): boolean {
  if (!(morning.from < morning.to && morning.to <= afternoon.from && afternoon.from < afternoon.to)) {
    return false;
  }
  const starts = slotStarts.map(minutes).sort((a, b) => a - b);
  return starts.every(
    (start, index) =>
      [morning, afternoon].some(({ from, to }) => start >= minutes(from) && start + VISIT_MINUTES <= minutes(to)) &&
      (index === 0 || start - starts[index - 1] >= VISIT_MINUTES),
  );
}

/** Throws if the settings cannot be used: they are saved all together or not at all. */
export function checkCalendar({ periods }: CalendarSettings): void {
  if (!coversTheYear(periods)) {
    throw new InvalidPeriods();
  }
  if (!periods.every(hasValidHours)) {
    throw new InvalidOpeningHours();
  }
}
