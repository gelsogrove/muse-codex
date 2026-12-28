import { read, save, type Failure, type Loaded } from './http';

export type { Failure, Loaded };

export interface TimeRange {
  from: string;
  to: string;
}

export interface Period {
  name: string;
  /** 'MM-DD', both included. */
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
  /** 'MM-DD', or 'easter'. */
  specialClosures: string[];
}

export interface CalendarDay {
  /** 'YYYY-MM-DD'. */
  day: string;
  /** Empty when the museum is closed. */
  slots: string[];
}

/** Nothing was saved: these days have bookings that the change would leave out. */
export interface Booked {
  status: 'booked';
  /** 'YYYY-MM-DD', in order. */
  days: string[];
}

export type DayResult = 'ok' | Booked | Failure;

function booked(answer: unknown): Booked | undefined {
  const { days } = answer as { days?: unknown };
  return Array.isArray(days) ? { status: 'booked', days: days as string[] } : undefined;
}

const BOOKED = { DAYS_WITH_BOOKINGS: booked };

const SAVE_ERRORS = {
  INVALID_PERIODS: 'invalid-periods',
  INVALID_OPENING_HOURS: 'invalid-opening-hours',
  INVALID_REQUEST: 'invalid-request',
} as const;

export type SaveResult = 'ok' | (typeof SAVE_ERRORS)[keyof typeof SAVE_ERRORS] | Booked | Failure;

const PATH = '/api/admin/calendar';

export function fetchCalendarSettings(): Promise<Loaded<CalendarSettings>> {
  return read<CalendarSettings>(
    PATH,
    (settings) => Array.isArray(settings.periods) && Array.isArray(settings.specialClosures),
  );
}

export function fetchCalendarDays(month: string): Promise<Loaded<CalendarDay[]>> {
  return read<CalendarDay[]>(`${PATH}/days?month=${month}`, Array.isArray);
}

export function saveCalendarSettings(settings: CalendarSettings): Promise<SaveResult> {
  return save(PATH, settings, SAVE_ERRORS, BOOKED);
}

export function setCalendarDayOpen(day: string, open: boolean): Promise<DayResult> {
  return save<never, Booked>(`${PATH}/days/${day}`, { open }, {}, BOOKED);
}
