import { daysLeftOut } from './bookings';
import { INITIAL_CALENDAR } from './calendar';

const initial = { settings: INITIAL_CALENDAR, chosen: new Map<string, boolean>() };
const closing = (...days: string[]) => ({ ...initial, chosen: new Map(days.map((day) => [day, false])) });

/** Wednesday 13 and Tuesday 19 January 2027, both open with the initial settings. */
const visits = [
  { day: '2027-01-19', start: '10:00' },
  { day: '2027-01-13', start: '11:30' },
  { day: '2027-01-13', start: '10:00' },
];

describe('daysLeftOut', () => {
  it('lists once, in order, the days of the visits that are not offered any more', () => {
    expect(daysLeftOut(visits, initial, closing('2027-01-19', '2027-01-13'))).toEqual(['2027-01-13', '2027-01-19']);
  });

  it('lists nothing when every visit is still offered', () => {
    expect(daysLeftOut(visits, initial, closing('2027-01-20'))).toEqual([]);
  });

  it('leaves out of the list a visit that was not offered before the change either', () => {
    expect(daysLeftOut(visits, closing('2027-01-13'), closing('2027-01-13', '2027-01-19'))).toEqual(['2027-01-19']);
  });
});
