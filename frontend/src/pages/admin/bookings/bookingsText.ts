import type { BookingDetail, BookingRow } from '../../../api/adminBookings';
import { capitalize } from '../../../../../backend/src/shared/capitalize';
import { fullDay, languageName, money } from '../../../../../backend/src/shared/visitText';

// Days are 'YYYY-MM-DD' and are never converted to the time zone of the browser.

/** For a booking more than 12 months after the visit: the server has emptied its contact, name included. */
export const ERASED = {
  name: 'Dati eliminati',
  inButtonLabel: 'con i dati eliminati',
  inDetail: 'Eliminati 12 mesi dopo la visita',
};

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

/** How much the new total is above or below the previous one. */
export function differenceText(cents: number): string {
  const sign = cents > 0 ? '+' : cents < 0 ? '−' : '';
  return `${sign}${money('it', Math.abs(cents))}`;
}

/** Cancelled bookings stay in the list, but their people are not expected. */
function expected(rows: BookingRow[]): BookingRow[] {
  return rows.filter((row) => !row.cancelled);
}

/** Not a visit of a day already past. For one of today the server knows whether it has started. */
export function canBeCancelled({ day, cancelled }: Pick<BookingDetail, 'day' | 'cancelled'>, now: Date): boolean {
  return !cancelled && day >= todayAtMuseum(now);
}

export function daySummary(day: string, all: BookingRow[]): string {
  const rows = expected(all);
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
  for (const { start, participants } of expected(rows)) {
    totals.set(start, (totals.get(start) ?? 0) + participants);
  }
  return Array.from(totals, ([start, people]) => ({ start, people }));
}
