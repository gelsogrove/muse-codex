import { daysOfMonth, leadingBlanks } from './month';

describe('leadingBlanks', () => {
  it.each([
    ['2027-02', 0], // starts on Monday
    ['2027-07', 3], // Thursday
    ['2027-08', 6], // Sunday
  ])('puts the first day of %s after %i empty places, Monday first', (month, blanks) => {
    expect(leadingBlanks(month)).toBe(blanks);
  });
});

describe('daysOfMonth', () => {
  it.each([
    ['2027-02', 28, '2027-02-28'],
    ['2028-02', 29, '2028-02-29'],
    ['2027-12', 31, '2027-12-31'],
  ])('lists the %i days of %s', (month, length, last) => {
    const days = daysOfMonth(month);

    expect(days).toHaveLength(length);
    expect(days[0]).toBe(`${month}-01`);
    expect(days.at(-1)).toBe(last);
  });
});
