import { Admin } from '../domain/access';
import { type CalendarSettings, INITIAL_CALENDAR, slotsOn } from '../domain/calendar';
import type { CalendarStore } from '../ports/calendarStore';
import { saveCalendarSettings } from './saveCalendarSettings';
import { setCalendarDay } from './setCalendarDay';

const admin = Admin.from({ username: 'anna', role: 'admin' });

/** A fake store that keeps settings and choices in memory. */
function setup() {
  let settings: CalendarSettings = INITIAL_CALENDAR;
  const days = new Map<string, boolean>();
  const store: jest.Mocked<CalendarStore> = {
    getSettings: jest.fn(async () => settings),
    saveSettings: jest.fn(async (saved: CalendarSettings) => void (settings = saved)),
    findDays: jest.fn(),
    saveDay: jest.fn(async (day: string, open: boolean) => void days.set(day, open)),
    deleteDay: jest.fn(async (day: string) => void days.delete(day)),
  };
  const slots = async (day: string) => slotsOn(day, await store.getSettings(), days.get(day));
  return { store, days, slots };
}

describe('setCalendarDay', () => {
  it('saves the closing of a day that the rules leave open', async () => {
    const { store, days, slots } = setup();

    await setCalendarDay(admin, store, '2027-07-06', false);

    expect([...days]).toEqual([['2027-07-06', false]]);
    await expect(slots('2027-07-06')).resolves.toEqual([]);
  });

  it('saves the opening of a day that the rules close', async () => {
    const { store, days, slots } = setup();

    await setCalendarDay(admin, store, '2027-07-05', true);

    expect([...days]).toEqual([['2027-07-05', true]]);
    await expect(slots('2027-07-05')).resolves.toEqual(['10:00', '11:30', '16:00', '17:30']);
  });

  it.each([
    ['2027-07-06', true],
    ['2027-07-05', false],
  ])('forgets the choice when %s goes back to what the rules say', async (day, byRules) => {
    const { store, days } = setup();
    await setCalendarDay(admin, store, day, !byRules);

    await setCalendarDay(admin, store, day, byRules);

    expect([...days]).toEqual([]);
  });

  it('lets a later change of the rules reach a day that was closed and reopened', async () => {
    const { store, slots } = setup();
    await setCalendarDay(admin, store, '2027-07-06', false);
    await setCalendarDay(admin, store, '2027-07-06', true);
    const periods = INITIAL_CALENDAR.periods.map((period) =>
      period.name === 'Estate' ? { ...period, closedWeekday: 2 } : period,
    );

    await saveCalendarSettings(admin, store, { ...INITIAL_CALENDAR, periods });

    await expect(slots('2027-07-06')).resolves.toEqual([]);
  });

  it('keeps a day closed when the settings are saved', async () => {
    const { store, slots } = setup();
    await setCalendarDay(admin, store, '2027-07-06', false);

    await saveCalendarSettings(admin, store, { ...INITIAL_CALENDAR, specialClosures: [] });

    await expect(slots('2027-07-06')).resolves.toEqual([]);
  });
});
