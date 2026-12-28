import { refusalText } from './entranceText';

// 23:30 in UTC is already the next day at the museum.
const now = new Date('2027-01-11T23:30:00Z');

describe('refusalText', () => {
  it.each([
    [{ reason: 'unknown-code' }, { reason: 'Codice non riconosciuto' }],
    [{ reason: 'cancelled' }, { reason: 'Prenotazione cancellata' }],
    [{ reason: 'already-entered', day: '2027-01-12', time: '11:28' }, { reason: 'Codice già usato alle 11:28' }],
    [
      { reason: 'already-entered', day: '2027-01-11', time: '11:28' },
      { reason: 'Codice già usato l’11 gennaio 2027 alle 11:28' },
    ],
    [
      { reason: 'already-entered', day: '2027-01-08', time: '11:28' },
      { reason: 'Codice già usato l’8 gennaio 2027 alle 11:28' },
    ],
    [
      { reason: 'already-entered', day: '2027-01-18', time: '11:28' },
      { reason: 'Codice già usato il 18 gennaio 2027 alle 11:28' },
    ],
    [
      { reason: 'other-day', day: '2027-01-19', start: '10:00' },
      { reason: 'Prenotazione di un altro giorno', detail: 'È per martedì 19 gennaio 2027 alle 10:00.' },
    ],
    [
      { reason: 'other-time', day: '2027-01-12', start: '15:00' },
      { reason: 'Prenotazione di un altro orario', detail: 'È per oggi alle 15:00.' },
    ],
  ] as const)('writes %j', (refusal, text) => {
    expect(refusalText(refusal, now)).toEqual(text);
  });
});
