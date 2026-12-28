import { lastThirtyDays, periodError, periodText } from './statisticsText';

describe('lastThirtyDays', () => {
  it('ends on today at the museum, today included', () => {
    // Past midnight in Rossano, not yet in UTC.
    expect(lastThirtyDays(new Date('2027-01-30T23:30:00Z'))).toEqual({ from: '2027-01-02', to: '2027-01-31' });
  });
});

describe('periodText', () => {
  it('writes the two days of the period', () => {
    expect(periodText({ from: '2027-01-01', to: '2027-01-31' })).toBe('Dal 1 gennaio 2027 al 31 gennaio 2027');
  });
});

describe('periodError', () => {
  const MISSING = 'Scegli tutte e due le date.';
  const REVERSED = 'La data «Al» non può essere prima di «Dal».';
  const TOO_LONG = 'Scegli un periodo di 5 anni al massimo.';

  it.each([
    ['', '2027-01-31', MISSING],
    ['2027-01-01', '', MISSING],
    ['0002-01-01', '2027-01-31', MISSING],
    ['2027-01-02', '2027-01-01', REVERSED],
    ['2027-01-01', '2032-01-01', TOO_LONG],
    ['2027-01-01', '2027-01-01', null],
    ['2027-01-01', '2031-12-31', null],
  ])('from «%s» to «%s» is %s', (from, to, expected) => {
    expect(periodError({ from, to })).toBe(expected);
  });
});
