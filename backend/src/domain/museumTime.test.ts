import { bookableDays, museumTime } from './museumTime';

describe('museumTime', () => {
  it.each([
    ['2026-12-31T23:05:00Z', '2027-01-01', '00:05'], // winter, one hour ahead
    ['2027-07-05T22:30:00Z', '2027-07-06', '00:30'], // summer, two hours ahead
    ['2027-07-06T07:59:59Z', '2027-07-06', '09:59'],
    ['2027-01-12T11:00:00Z', '2027-01-12', '12:00'],
  ])('reads %s as %s %s in Rossano', (instant, day, time) => {
    expect(museumTime(new Date(instant))).toEqual({ day, time });
  });
});

describe('bookableDays', () => {
  it('goes from today to the same day three months later, both included', () => {
    const days = bookableDays('2026-12-25');

    expect(days[0]).toBe('2026-12-25');
    expect(days[1]).toBe('2026-12-26');
    expect(days.at(-1)).toBe('2027-03-25');
    expect(days).toHaveLength(91);
  });

  it.each([
    ['2026-11-30', '2027-02-28'],
    ['2027-11-30', '2028-02-29'],
    ['2027-01-31', '2027-04-30'],
    ['2027-03-31', '2027-06-30'],
    ['2027-02-28', '2027-05-28'],
  ])('ends, from %s, on %s', (today, last) => {
    expect(bookableDays(today).at(-1)).toBe(last);
  });
});
