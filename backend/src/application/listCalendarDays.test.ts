import { Admin } from '../domain/access';
import { INITIAL_CALENDAR } from '../domain/calendar';
import type { CalendarDayChoice, CalendarStore } from '../ports/calendarStore';
import { listCalendarDays } from './listCalendarDays';

const admin = Admin.from({ username: 'anna', role: 'admin' });

function fakeStore(choices: CalendarDayChoice[] = []): jest.Mocked<CalendarStore> {
  return {
    getSettings: jest.fn().mockResolvedValue(INITIAL_CALENDAR),
    saveSettings: jest.fn(),
    findDays: jest.fn().mockResolvedValue(choices),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
}

describe('listCalendarDays', () => {
  it('returns every day of the month, with no slots on the closed ones', async () => {
    const days = await listCalendarDays(admin, fakeStore(), '2027-07');

    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({ day: '2027-07-01', slots: ['10:00', '11:30', '16:00', '17:30'] });
    expect(days[30].day).toBe('2027-07-31');
    expect(days.filter(({ slots }) => slots.length === 0).map(({ day }) => day)).toEqual([
      '2027-07-05',
      '2027-07-12',
      '2027-07-19',
      '2027-07-26',
    ]);
  });

  it.each([
    ['2027-02', '2027-02-28'],
    ['2028-02', '2028-02-29'],
    ['2027-04', '2027-04-30'],
    ['2027-12', '2027-12-31'],
  ])('reads the choices of %s up to its last day, %s', async (month, last) => {
    const store = fakeStore();

    const days = await listCalendarDays(admin, store, month);

    expect(days.at(-1)?.day).toBe(last);
    expect(store.findDays).toHaveBeenCalledWith(`${month}-01`, last);
  });

  it('applies the days opened and closed by hand', async () => {
    const store = fakeStore([
      { day: '2027-07-05', open: true },
      { day: '2027-07-06', open: false },
    ]);

    const days = await listCalendarDays(admin, store, '2027-07');

    expect(days[4].slots).toEqual(['10:00', '11:30', '16:00', '17:30']);
    expect(days[5].slots).toEqual([]);
  });
});
