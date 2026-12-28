import type { StatisticsBooking } from '../domain/statistics';

/** Apart from BookingReader: the statistics never read the contacts. */
export interface StatisticsReader {
  /** The bookings not cancelled with the visit between the two days, both included. */
  findConfirmed(from: string, to: string): Promise<StatisticsBooking[]>;
}
