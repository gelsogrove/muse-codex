import { Admin } from '../domain/access';
import { INITIAL_CALENDAR, InvalidOpeningHours, InvalidPeriods } from '../domain/calendar';
import type { CalendarStore } from '../ports/calendarStore';
import { getCalendarSettings } from './getCalendarSettings';
import { saveCalendarSettings } from './saveCalendarSettings';

const admin = Admin.from({ username: 'anna', role: 'admin' });

function fakeStore(): jest.Mocked<CalendarStore> {
  return {
    getSettings: jest.fn().mockResolvedValue(INITIAL_CALENDAR),
    saveSettings: jest.fn(),
    findDays: jest.fn(),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
}

describe('getCalendarSettings', () => {
  it('returns the settings of the store', async () => {
    await expect(getCalendarSettings(admin, fakeStore())).resolves.toBe(INITIAL_CALENDAR);
  });
});

describe('saveCalendarSettings', () => {
  it('saves valid settings without touching the single days', async () => {
    const store = fakeStore();
    const settings = { ...INITIAL_CALENDAR, specialClosures: ['08-15'] };

    await saveCalendarSettings(admin, store, settings);

    expect(store.saveSettings).toHaveBeenCalledWith(settings);
    expect(store.saveDay).not.toHaveBeenCalled();
    expect(store.deleteDay).not.toHaveBeenCalled();
  });

  it.each([
    ['with days without a period', { ...INITIAL_CALENDAR, periods: [] }, InvalidPeriods],
    [
      'with a visit outside the opening hours',
      { ...INITIAL_CALENDAR, periods: INITIAL_CALENDAR.periods.map((period) => ({ ...period, slotStarts: ['08:00'] })) },
      InvalidOpeningHours,
    ],
  ])('saves nothing %s', async (_case, settings, error) => {
    const store = fakeStore();

    await expect(saveCalendarSettings(admin, store, settings)).rejects.toThrow(error);

    expect(store.saveSettings).not.toHaveBeenCalled();
  });
});
