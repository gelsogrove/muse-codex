import { isStatisticsPeriod } from './statisticsPeriod';

describe('isStatisticsPeriod', () => {
  it.each([
    ['one day', '2027-01-11', '2027-01-11'],
    ['five years', '2027-01-01', '2031-12-31'],
    ['five years from 29 February', '2028-02-29', '2033-02-28'],
  ])('accepts %s', (_case, from, to) => {
    expect(isStatisticsPeriod(from, to)).toBe(true);
  });

  it.each([
    ['an end before the start', '2027-01-12', '2027-01-11'],
    ['a day beyond five years', '2027-01-01', '2032-01-01'],
    ['a day beyond five years from 29 February', '2028-02-29', '2033-03-01'],
  ])('refuses %s', (_case, from, to) => {
    expect(isStatisticsPeriod(from, to)).toBe(false);
  });
});
