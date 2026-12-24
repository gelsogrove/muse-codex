/** National holidays with a fixed date, as month and day. */
const FIXED_HOLIDAYS = ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26'];

// St Francis (4 October) is a national holiday again from this year.
const ST_FRANCIS = '10-04';
const ST_FRANCIS_SINCE = 2026;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Gregorian computus (Meeus/Jones/Butcher). Returns month and day, as 'MM-DD'. */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1;
  return `${String(month).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}`;
}

/** The only place that says which days are holidays. `day` is 'YYYY-MM-DD'. */
export function isHoliday(day: string): boolean {
  const year = Number(day.slice(0, 4));
  const monthDay = day.slice(5);
  // Both ends are read as UTC, so no time zone is involved.
  const previousDay = new Date(Date.parse(day) - DAY_MS).toISOString().slice(5, 10);
  return (
    FIXED_HOLIDAYS.includes(monthDay) ||
    (monthDay === ST_FRANCIS && year >= ST_FRANCIS_SINCE) ||
    monthDay === easterSunday(year) ||
    previousDay === easterSunday(year) // Easter Monday
  );
}
