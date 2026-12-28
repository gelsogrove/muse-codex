import { fullDay } from '../../../../backend/src/shared/visitText';
import type { Refusal } from '../../api/entrance';
import { paymentDay, todayAtMuseum } from '../admin/bookings/bookingsText';

// Italian only: the operator area has no translation files.

export interface RefusalText {
  reason: string;
  detail?: string;
}

/** The article goes with the number: in Italian «otto» and «undici» begin with a vowel. */
function onDay(day: string): string {
  const date = Number(day.slice(8));
  return `${date === 8 || date === 11 ? 'l’' : 'il '}${paymentDay(day)}`;
}

/** What the operator reads about a group that cannot enter. */
export function refusalText(refusal: Refusal, now: Date): RefusalText {
  switch (refusal.reason) {
    case 'unknown-code':
      return { reason: 'Codice non riconosciuto' };
    case 'cancelled':
      return { reason: 'Prenotazione cancellata' };
    case 'already-entered': {
      const when = refusal.day === todayAtMuseum(now) ? '' : ` ${onDay(refusal.day)}`;
      return { reason: `Codice già usato${when} alle ${refusal.time}` };
    }
    case 'other-day':
      return {
        reason: 'Prenotazione di un altro giorno',
        detail: `È per ${fullDay('it', refusal.day)} alle ${refusal.start}.`,
      };
    case 'other-time':
      return { reason: 'Prenotazione di un altro orario', detail: `È per oggi alle ${refusal.start}.` };
  }
}
