import {
  closedDayText,
  closureName,
  currentMonth,
  daysInMonth,
  leadingBlanks,
  listedDays,
  longDay,
  monthName,
  monthTitle,
  periodDates,
  shiftMonth,
  sortClosures,
  startsText,
  timeRange,
} from './calendarText';

describe('months', () => {
  it.each([
    ['2027-07', 1, '2027-08'],
    ['2027-07', -1, '2027-06'],
    ['2027-12', 1, '2028-01'],
    ['2027-01', -1, '2026-12'],
  ])('moves from %s by %i to %s', (month, step, expected) => {
    expect(shiftMonth(month, step)).toBe(expected);
  });

  it('takes the month of a date as the browser sees it', () => {
    expect(currentMonth(new Date(2027, 0, 1, 0, 30))).toBe('2027-01');
  });

  it.each([
    ['2027-02', 0], // starts on Monday
    ['2027-07', 3], // Thursday
    ['2027-08', 6], // Sunday
  ])('puts the first day of %s after %i empty places, Monday first', (month, blanks) => {
    expect(leadingBlanks(month)).toBe(blanks);
  });

  it('writes the month and year with a capital letter', () => {
    expect(monthTitle('2027-01')).toBe('Gennaio 2027');
  });

  it('names a month of the year', () => {
    expect(monthName(8)).toBe('agosto');
  });

  it.each([
    [1, 31],
    [2, 29],
    [4, 30],
  ])('offers for month %i a yearly date up to day %i', (month, days) => {
    expect(daysInMonth(month)).toBe(days);
  });
});

describe('days', () => {
  it('writes a day in full', () => {
    expect(longDay('2027-07-06')).toBe('martedì 6 luglio 2027');
  });

  it('writes the dates of a period', () => {
    expect(periodDates('09-08', '06-30')).toBe('8 set - 30 giu');
  });

  it.each(['', '09-', '-08'])('writes a dash for the incomplete date "%s"', (date) => {
    expect(periodDates(date, '06-30')).toBe('- - 30 giu');
  });
});

describe('lists of days', () => {
  const days = (count: number) =>
    Array.from({ length: count }, (_, index) => `2027-01-${String(index + 1).padStart(2, '0')}`);

  it('writes each day in full', () => {
    expect(listedDays(['2027-01-12', '2027-01-14'])).toBe('martedì 12 gennaio 2027, giovedì 14 gennaio 2027');
  });

  it('writes every day, however many they are', () => {
    const listed = listedDays(days(12));

    expect(listed.split(', ')).toHaveLength(12);
    expect(listed).toMatch(/, martedì 12 gennaio 2027$/);
  });
});

describe('times', () => {
  it('writes a range of hours without the leading zero', () => {
    expect(timeRange({ from: '09:30', to: '12:30' })).toBe('9:30 - 12:30');
  });

  it('writes a dash for a missing time', () => {
    expect(timeRange({ from: '', to: '12:30' })).toBe('- - 12:30');
  });

  it('writes the starts of the visits in order, without the empty ones', () => {
    expect(startsText(['11:30', '', '09:00'])).toBe('9:00, 11:30');
  });

  it('writes a dash without any start', () => {
    expect(startsText([''])).toBe('-');
  });
});

describe('closing day', () => {
  it.each([
    [1, null, 'lunedì'],
    [1, 8, 'lunedì, non ad agosto'],
    [0, 5, 'domenica, non a maggio'],
    [null, null, '-'],
  ])('writes weekday %s except month %s as "%s"', (closedWeekday, closedWeekdayExceptMonth, expected) => {
    expect(closedDayText({ closedWeekday, closedWeekdayExceptMonth })).toBe(expected);
  });
});

describe('special closures', () => {
  it.each([
    ['01-01', '1 gennaio'],
    ['easter', 'Pasqua'],
  ])('names %s as %s', (closure, name) => {
    expect(closureName(closure)).toBe(name);
  });

  it('orders them along the year, Easter in the spring', () => {
    const closures = ['12-25', 'easter', '05-01', '01-01'];

    expect(sortClosures(closures)).toEqual(['01-01', 'easter', '05-01', '12-25']);
    expect(closures[0]).toBe('12-25');
  });
});
