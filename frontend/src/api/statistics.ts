import type { AnyTariff } from './adminBookings';
import type { Language } from './guides';
import { read, type Loaded } from './http';

/** The two free tariffs are not told apart: the server gives only their sum. */
export type StatisticsTariff = Exclude<AnyTariff, 'childUnder7' | 'disability'> | 'free';

/** Totals of the confirmed bookings of the visits of a period. */
export interface Statistics {
  visitors: number;
  bookings: number;
  /** Euro cents. */
  revenue: number;
  /** 'YYYY-MM': every month of the period, also with no visitors. */
  months: { month: string; visitors: number }[];
  languages: { language: Language; visits: number }[];
  tariffs: { tariff: StatisticsTariff; people: number }[];
  /** Only the guides with a visit, the busiest first. */
  guides: { id: number; firstName: string; lastName: string; visits: number }[];
}

/** `from` and `to` are 'YYYY-MM-DD', both included. */
export function fetchStatistics(from: string, to: string): Promise<Loaded<Statistics>> {
  return read<Statistics>(
    `/api/admin/statistics?from=${from}&to=${to}`,
    (body) =>
      typeof body?.visitors === 'number' &&
      typeof body.bookings === 'number' &&
      typeof body.revenue === 'number' &&
      [body.months, body.languages, body.tariffs, body.guides].every(Array.isArray),
  );
}
