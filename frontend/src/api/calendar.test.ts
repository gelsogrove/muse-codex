import {
  fetchCalendarDays,
  fetchCalendarSettings,
  saveCalendarSettings,
  setCalendarDayOpen,
  type CalendarSettings,
} from './calendar';

const settings: CalendarSettings = { periods: [], specialClosures: ['easter'] };

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

function fail() {
  global.fetch = jest.fn().mockRejectedValue(new Error('network error'));
}

const calls: [string, () => Promise<unknown>][] = [
  ['fetchCalendarSettings', () => fetchCalendarSettings()],
  ['saveCalendarSettings', () => saveCalendarSettings(settings)],
  ['fetchCalendarDays', () => fetchCalendarDays('2027-07')],
  ['setCalendarDayOpen', () => setCalendarDayOpen('2027-07-06', false)],
];

describe('fetchCalendarSettings', () => {
  it('reads the settings', async () => {
    respondWith(200, settings);

    await expect(fetchCalendarSettings()).resolves.toEqual({ status: 'ok', data: settings });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/calendar', { signal: expect.any(AbortSignal) });
  });

  it('is unavailable when the answer is not a configuration', async () => {
    respondWith(200, {});

    await expect(fetchCalendarSettings()).resolves.toEqual({ status: 'unavailable' });
  });
});

describe('fetchCalendarDays', () => {
  it('reads the days of a month', async () => {
    const days = [{ day: '2027-07-01', slots: ['10:00'] }];
    respondWith(200, days);

    await expect(fetchCalendarDays('2027-07')).resolves.toEqual({ status: 'ok', data: days });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/calendar/days?month=2027-07', {
      signal: expect.any(AbortSignal),
    });
  });

  it('is unavailable when the answer is not a list', async () => {
    respondWith(200, {});

    await expect(fetchCalendarDays('2027-07')).resolves.toEqual({ status: 'unavailable' });
  });
});

describe('saveCalendarSettings', () => {
  it('replaces the whole configuration', async () => {
    respondWith(204);

    await expect(saveCalendarSettings(settings)).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/calendar', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    [400, 'INVALID_PERIODS', 'invalid-periods'],
    [400, 'INVALID_OPENING_HOURS', 'invalid-opening-hours'],
    [400, 'INVALID_REQUEST', 'invalid-request'],
    [400, 'SOMETHING_ELSE', 'unavailable'],
    [500, 'INTERNAL_ERROR', 'unavailable'],
    [401, 'UNAUTHENTICATED', 'expired'],
    [403, 'FORBIDDEN', 'expired'],
  ])('reads status %i with code %s as %s', async (status, code, expected) => {
    respondWith(status, { code });

    await expect(saveCalendarSettings(settings)).resolves.toBe(expected);
  });
});

describe('setCalendarDayOpen', () => {
  it('closes a day', async () => {
    respondWith(204);

    await expect(setCalendarDayOpen('2027-07-06', false)).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/calendar/days/2027-07-06', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: '{"open":false}',
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    [401, 'expired'],
    [403, 'expired'],
    [400, 'unavailable'],
    [500, 'unavailable'],
  ])('reads status %i as %s', async (status, expected) => {
    respondWith(status);

    await expect(setCalendarDayOpen('2027-07-06', true)).resolves.toBe(expected);
  });
});

describe('refusals because of the bookings', () => {
  const days = ['2027-01-12', '2027-01-14'];

  it.each<[string, () => Promise<unknown>]>([
    ['saveCalendarSettings', () => saveCalendarSettings(settings)],
    ['setCalendarDayOpen', () => setCalendarDayOpen('2027-01-12', false)],
  ])('tells %s which days are booked', async (_name, call) => {
    respondWith(409, { code: 'DAYS_WITH_BOOKINGS', days });

    await expect(call()).resolves.toEqual({ status: 'booked', days });
  });

  it('is unavailable when the days are missing', async () => {
    respondWith(409, { code: 'DAYS_WITH_BOOKINGS' });

    await expect(saveCalendarSettings(settings)).resolves.toBe('unavailable');
    await expect(setCalendarDayOpen('2027-01-12', false)).resolves.toBe('unavailable');
  });
});

describe('common outcomes', () => {
  it.each([401, 403])('tells that the session is over on status %i', async (status) => {
    respondWith(status);

    await expect(fetchCalendarSettings()).resolves.toEqual({ status: 'expired' });
    await expect(fetchCalendarDays('2027-07')).resolves.toEqual({ status: 'expired' });
  });

  it('is unavailable when the API cannot be reached', async () => {
    fail();

    await expect(fetchCalendarSettings()).resolves.toEqual({ status: 'unavailable' });
    await expect(fetchCalendarDays('2027-07')).resolves.toEqual({ status: 'unavailable' });
    await expect(saveCalendarSettings(settings)).resolves.toBe('unavailable');
    await expect(setCalendarDayOpen('2027-07-06', true)).resolves.toBe('unavailable');
  });

  it.each(calls)('stops %s after 5 seconds', async (_name, call) => {
    const timeout = jest.spyOn(AbortSignal, 'timeout');
    respondWith(204);

    await call();

    expect(timeout).toHaveBeenCalledWith(5000);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: timeout.mock.results[0].value }),
    );
    timeout.mockRestore();
  });
});
