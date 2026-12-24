import { easterSunday, isHoliday } from './holidays';

describe('easterSunday', () => {
  // Published dates, including the two that need the correction of the lunar cycle (2049, 2076).
  it.each([
    [2024, '03-31'],
    [2025, '04-20'],
    [2026, '04-05'],
    [2027, '03-28'],
    [2028, '04-16'],
    [2038, '04-25'],
    [2049, '04-18'],
    [2076, '04-19'],
    [2285, '03-22'],
  ])('falls in %i on %s', (year, date) => {
    expect(easterSunday(year)).toBe(date);
  });
});

describe('isHoliday', () => {
  it.each([
    '2027-01-01',
    '2027-01-06',
    '2027-03-28',
    '2027-03-29',
    '2027-04-25',
    '2027-05-01',
    '2027-06-02',
    '2027-08-15',
    '2027-10-04',
    '2027-11-01',
    '2027-12-08',
    '2027-12-25',
    '2027-12-26',
  ])('is true for %s', (day) => {
    expect(isHoliday(day)).toBe(true);
  });

  it('follows Easter from year to year', () => {
    expect(isHoliday('2028-04-16')).toBe(true);
    expect(isHoliday('2028-04-17')).toBe(true);
    expect(isHoliday('2028-03-28')).toBe(false);
  });

  it('counts Easter Monday also when it is in the month after Easter', () => {
    // Easter 2024 is 31 March.
    expect(isHoliday('2024-04-01')).toBe(true);
  });

  it('counts 4 October only from 2026', () => {
    expect(isHoliday('2025-10-04')).toBe(false);
    expect(isHoliday('2026-10-04')).toBe(true);
  });

  it.each(['2027-01-10', '2027-01-12', '2027-03-27', '2027-03-30', '2027-12-24'])('is false for %s', (day) => {
    expect(isHoliday(day)).toBe(false);
  });
});
