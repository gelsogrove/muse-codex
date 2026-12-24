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

/** 'expired': the session is over, or it is not an administrator's. */
export type Failure = 'expired' | 'unavailable';

export type Loaded<T> = { status: 'ok'; data: T } | { status: Failure };

export type DayResult = 'ok' | Failure;

const SAVE_ERRORS = {
  INVALID_PERIODS: 'invalid-periods',
  INVALID_OPENING_HOURS: 'invalid-opening-hours',
  INVALID_REQUEST: 'invalid-request',
} as const;

export type SaveResult = 'ok' | (typeof SAVE_ERRORS)[keyof typeof SAVE_ERRORS] | Failure;

const PATH = '/api/admin/calendar';

/** After this time an API that does not answer counts as unavailable. */
const TIMEOUT_MS = 5000;

function failureOf(status: number): Failure {
  return status === 401 || status === 403 ? 'expired' : 'unavailable';
}

function put(path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function read<T>(path: string, isExpected: (body: T) => boolean): Promise<Loaded<T>> {
  try {
    const response = await fetch(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      return { status: failureOf(response.status) };
    }
    const data = (await response.json()) as T;
    return isExpected(data) ? { status: 'ok', data } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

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
    const response = await put(PATH, settings);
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
    const response = await put(`${PATH}/days/${day}`, { open });
    return response.ok ? 'ok' : failureOf(response.status);
  } catch {
    return 'unavailable';
  }
}
