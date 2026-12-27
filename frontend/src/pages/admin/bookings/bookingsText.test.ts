import { canBeCancelled, daySummary, guideText, isWholeDay, longDay, paymentDay, peoplePerStart, peopleText, shiftDay, todayAtMuseum, seatsText, differenceText } from './bookingsText';
import { annaDetail, annaRow, paoloRow } from './testData';

describe('todayAtMuseum', () => {
  it.each([
    ['2027-01-11T22:59:00Z', '2027-01-11'],
    ['2027-01-11T23:00:00Z', '2027-01-12'],
    // Summer time: two hours ahead.
    ['2027-07-11T22:00:00Z', '2027-07-12'],
  ])('at %s is %s', (now, day) => {
    expect(todayAtMuseum(new Date(now))).toBe(day);
  });
});

describe('shiftDay', () => {
  it.each([
    ['2027-01-31', 1, '2027-02-01'],
    ['2027-01-01', -1, '2026-12-31'],
    ['2027-03-28', 1, '2027-03-29'],
  ])('moves %s by %i to %s', (day, step, expected) => {
    expect(shiftDay(day, step)).toBe(expected);
  });
});

describe('isWholeDay', () => {
  it.each(['', '0002-01-12', '0020-01-12', '0202-01-12'])('is false for «%s», still being written', (value) => {
    expect(isWholeDay(value)).toBe(false);
  });

  it('is true for a day with a year of four digits', () => {
    expect(isWholeDay('2027-01-12')).toBe(true);
  });
});

describe('texts', () => {
  it('writes the day of the list with its weekday', () => {
    expect(longDay('2027-01-12')).toBe('Martedì 12 gennaio 2027');
  });

  it('writes the day of the payment', () => {
    expect(paymentDay('2026-12-26')).toBe('26 dicembre 2026');
  });

  it('writes the guide with the language of the visit, or that there is none', () => {
    expect([guideText(annaRow), guideText(paoloRow)]).toEqual(['Maria Rossi · Italiano', 'Senza guida']);
  });

  it('counts one person and more people', () => {
    expect([peopleText(1), peopleText(12)]).toEqual(['1 persona', '12 persone']);
  });

  it('counts the bookings and the people of the day', () => {
    expect(daySummary('2027-01-12', [annaRow, paoloRow])).toBe(
      'Martedì 12 gennaio 2027 · 2 prenotazioni, 6 persone',
    );
    expect(daySummary('2027-01-12', [{ ...annaRow, participants: 1 }])).toBe(
      'Martedì 12 gennaio 2027 · 1 prenotazione, 1 persona',
    );
  });

  it('writes only the day when it has no booking', () => {
    expect(daySummary('2027-01-12', [])).toBe('Martedì 12 gennaio 2027');
  });
});

describe('peoplePerStart', () => {
  it('adds up the people of each start, in the order of the list', () => {
    const rows = [annaRow, { ...paoloRow, start: '10:00' }, paoloRow];

    expect(peoplePerStart(rows)).toEqual([
      { start: '10:00', people: 6 },
      { start: '11:30', people: 2 },
    ]);
  });
});

describe('seatsText', () => {
  it.each([
    [46, '46 posti'],
    [1, '1 posto'],
    [0, 'completo'],
  ])('writes %i seats left as «%s»', (seatsLeft, text) => {
    expect(seatsText(seatsLeft)).toBe(text);
  });
});

describe('cancelled bookings', () => {
  const cancelled = { ...paoloRow, id: 43, cancelled: true as const };

  it('are not counted in the summary of the day', () => {
    expect(daySummary('2027-01-12', [annaRow, cancelled])).toBe('Martedì 12 gennaio 2027 · 1 prenotazione, 4 persone');
    expect(daySummary('2027-01-12', [cancelled])).toBe('Martedì 12 gennaio 2027');
  });

  it('are not counted in the people of each start', () => {
    expect(peoplePerStart([annaRow, cancelled])).toEqual([{ start: '10:00', people: 4 }]);
  });
});

describe('canBeCancelled', () => {
  // Past midnight in Rossano, not yet in UTC: today at the museum is the 12th.
  const now = new Date('2027-01-11T23:30:00Z');

  it.each([
    ['2027-01-11', false],
    // For today the server decides: it knows whether the visit has started.
    ['2027-01-12', true],
    ['2027-01-13', true],
  ])('for a visit of %s is %s', (day, expected) => {
    expect(canBeCancelled({ ...annaDetail, day }, now)).toBe(expected);
  });

  it('is false for a booking already cancelled', () => {
    expect(canBeCancelled({ ...annaDetail, cancelled: true }, now)).toBe(false);
  });
});

describe('differenceText', () => {
  it.each([
    [1000, '+10 €'],
    [-1000, '−10 €'],
    [0, '0 €'],
    [250, '+2,50 €'],
  ])('writes %i cents as %s', (cents, text) => {
    expect(differenceText(cents).replace(/\s/g, ' ')).toBe(text);
  });
});
