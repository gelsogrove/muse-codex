import type { BookingRow } from '../../../api/adminBookings';
import { capitalize } from '../../../../../backend/src/shared/capitalize';
import { fullDay, languageName } from '../../../../../backend/src/shared/visitText';

// Days are 'YYYY-MM-DD' and are never converted to the time zone of the browser.

const museumDay = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const dayMonthAndYear = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function todayAtMuseum(now: Date): string {
  const parts = Object.fromEntries(museumDay.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function shiftDay(day: string, step: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + step)).toISOString().slice(0, 10);
}

/** False while the date field is being written: typing the year gives 0002, 0020 and so on. */
export function isWholeDay(value: string): boolean {
  return /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value);
}

export function longDay(day: string): string {
  return capitalize(fullDay('it', day));
}

export function paymentDay(day: string): string {
  return dayMonthAndYear.format(new Date(day));
}

/** The guide with the language of the visit: both or neither. */
export function guideText({ guide, language }: Pick<BookingRow, 'guide' | 'language'>): string {
  return guide && language ? `${guide.firstName} ${guide.lastName} · ${languageName('it', language)}` : 'Senza guida';
}

export function peopleText(people: number): string {
  return people === 1 ? '1 persona' : `${people} persone`;
}

export function seatsText(seatsLeft: number): string {
  if (seatsLeft === 0) {
    return 'completo';
  }
  return seatsLeft === 1 ? '1 posto' : `${seatsLeft} posti`;
}

export function daySummary(day: string, rows: BookingRow[]): string {
  if (rows.length === 0) {
    return longDay(day);
  }
  const bookings = rows.length === 1 ? '1 prenotazione' : `${rows.length} prenotazioni`;
  const people = rows.reduce((total, row) => total + row.participants, 0);
  return `${longDay(day)} · ${bookings}, ${peopleText(people)}`;
}

/** The rows come ordered by start. */
export function peoplePerStart(rows: BookingRow[]): { start: string; people: number }[] {
  const totals = new Map<string, number>();
  for (const { start, participants } of rows) {
    totals.set(start, (totals.get(start) ?? 0) + participants);
  }
  return Array.from(totals, ([start, people]) => ({ start, people }));
}
