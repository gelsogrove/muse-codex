import { isStatisticsPeriod, MAX_STATISTICS_YEARS } from '../../../../../backend/src/shared/statisticsPeriod';
import { isWholeDay, paymentDay, shiftDay, todayAtMuseum } from '../bookings/bookingsText';

/** Days are 'YYYY-MM-DD', both included. */
export interface Period {
  from: string;
  to: string;
}

/** The period the screen opens on. */
export function lastThirtyDays(now: Date): Period {
  const to = todayAtMuseum(now);
  return { from: shiftDay(to, -29), to };
}

export function periodText({ from, to }: Period): string {
  return `Dal ${paymentDay(from)} al ${paymentDay(to)}`;
}

/** Why the period cannot be shown, or null. */
export function periodError({ from, to }: Period): string | null {
  if (!isWholeDay(from) || !isWholeDay(to)) {
    return 'Scegli tutte e due le date.';
  }
  if (to < from) {
    return 'La data «Al» non può essere prima di «Dal».';
  }
  return isStatisticsPeriod(from, to) ? null : `Scegli un periodo di ${MAX_STATISTICS_YEARS} anni al massimo.`;
}
