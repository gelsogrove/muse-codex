import { failureOf, read, send, type Failure, type Loaded } from './http';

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

export type DayResult = 'ok' | Failure;

const SAVE_ERRORS = {
  INVALID_PERIODS: 'invalid-periods',
  INVALID_OPENING_HOURS: 'invalid-opening-hours',
  INVALID_REQUEST: 'invalid-request',
} as const;

export type SaveResult = 'ok' | (typeof SAVE_ERRORS)[keyof typeof SAVE_ERRORS] | Failure;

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

export async function saveCalendarSettings(settings: CalendarSettings): Promise<SaveResult> {
  try {
    const response = await send('PUT', PATH, settings);
    if (response.ok) {
      return 'ok';
    }
    const failure = failureOf(response.status);
    if (failure === 'expired') {
      return failure;
    }
    const { code } = (await response.json()) as { code?: string };
    return SAVE_ERRORS[code as keyof typeof SAVE_ERRORS] ?? failure;
  } catch {
    return 'unavailable';
  }
}

export async function setCalendarDayOpen(day: string, open: boolean): Promise<DayResult> {
  try {
    const response = await send('PUT', `${PATH}/days/${day}`, { open });
    return response.ok ? 'ok' : failureOf(response.status);
  } catch {
    return 'unavailable';
  }
}
