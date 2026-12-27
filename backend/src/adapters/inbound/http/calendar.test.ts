import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import { type CalendarSettings, INITIAL_CALENDAR } from '../../../domain/calendar';
import type { AccessStore } from '../../../ports/accessStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { GuideStore } from '../../../ports/guideStore';
import { createApp } from './app';
import { openApiDocument } from './openapi';

// Never used by these tests.
const bookingDependencies = { bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn().mockResolvedValue([]), create: jest.fn() }, bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() } };

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

const COOKIE = 'session=token';
const SUMMER = ['10:00', '11:30', '16:00', '17:30'];

/** A logged in user, and a fake calendar store that keeps settings and choices in memory. */
function setup(role: Role = 'admin') {
  let settings: CalendarSettings = INITIAL_CALENDAR;
  const days = new Map<string, boolean>();
  const store: jest.Mocked<CalendarStore> = {
    getSettings: jest.fn(async () => settings),
    saveSettings: jest.fn(async (saved: CalendarSettings) => void (settings = saved)),
    findDays: jest.fn(async (from: string, to: string) =>
      [...days].filter(([day]) => day >= from && day <= to).map(([day, open]) => ({ day, open })),
    ),
    saveDay: jest.fn(async (day: string, open: boolean) => void days.set(day, open)),
    deleteDay: jest.fn(async (day: string) => void days.delete(day)),
  };
  const accessStore: AccessStore = {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(async (tokenHash: string) =>
      tokenHash === hashToken('token') ? { username: 'anna', role, expiresAt: new Date(Date.now() + 60_000) } : undefined,
    ),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
  const guideStore: GuideStore = { findAll: jest.fn(), create: jest.fn(), update: jest.fn(), setActive: jest.fn() };
  const pricesAndLimitsStore = { get: jest.fn(), save: jest.fn() };
  const app = createApp({ database: { ping: async () => {} }, accessStore, calendarStore: store, guideStore, pricesAndLimitsStore, ...bookingDependencies, inTransaction: <T>(work: (stores: never) => Promise<T>) => work({ bookings: bookingDependencies.bookingStore, calendar: store } as never) });
  return { app, store };
}

type App = ReturnType<typeof setup>['app'];

const read = (app: App, path: string) => request(app).get(path).set('Cookie', COOKIE);
const put = (app: App, path: string) => request(app).put(path).set('Cookie', COOKIE);

/** The slots of one day, as the month endpoint tells them. */
async function slotsOf(app: App, day: string): Promise<string[]> {
  const response = await read(app, `/admin/calendar/days?month=${day.slice(0, 7)}`);
  return response.body.find((entry: { day: string }) => entry.day === day).slots;
}

const [winter, winterHolidays, summer] = INITIAL_CALENDAR.periods;

const withSummer = (change: object) => ({
  ...INITIAL_CALENDAR,
  periods: [winter, winterHolidays, { ...summer, ...change }],
});

describe('GET /admin/calendar', () => {
  it('answers 200 with the initial settings when nobody has saved them', async () => {
    const response = await read(setup().app, '/admin/calendar');

    expect(response.status).toBe(200);
    expect(response.body.periods.map(({ name }: { name: string }) => name)).toEqual([
      'Inverno',
      "Festivi d'inverno",
      'Estate',
    ]);
    expect(response.body.specialClosures).toEqual(['01-01', 'easter', '12-25']);
  });
});

describe('PUT /admin/calendar', () => {
  it('answers 204, and reads and slots follow the new settings', async () => {
    const { app } = setup();
    const settings = {
      ...withSummer({ afternoon: { from: '15:00', to: '20:00' }, slotStarts: ['10:00', '15:00'] }),
      specialClosures: ['07-07'],
    };

    const response = await put(app, '/admin/calendar').send(settings);

    expect(response.status).toBe(204);
    expect((await read(app, '/admin/calendar')).body).toEqual(settings);
    await expect(slotsOf(app, '2027-07-06')).resolves.toEqual(['10:00', '15:00']);
    await expect(slotsOf(app, '2027-07-07')).resolves.toEqual([]);
  });

  it('keeps closed a day closed by hand', async () => {
    const { app } = setup();
    await put(app, '/admin/calendar/days/2027-07-06').send({ open: false }).expect(204);

    await put(app, '/admin/calendar').send(withSummer({ slotStarts: ['10:00'] })).expect(204);

    await expect(slotsOf(app, '2027-07-06')).resolves.toEqual([]);
  });

  it('stores only the known fields', async () => {
    const { app, store } = setup();

    await put(app, '/admin/calendar')
      .send({ ...withSummer({ extra: 1 }), other: 2 })
      .expect(204);

    expect(store.saveSettings).toHaveBeenCalledWith(INITIAL_CALENDAR);
  });

  it.each([
    ['a day without a period', withSummer({ startsOn: '07-02' }), 'INVALID_PERIODS'],
    ['a day with two periods', withSummer({ startsOn: '06-30' }), 'INVALID_PERIODS'],
    [
      '29 February without a period',
      { ...INITIAL_CALENDAR, periods: [{ ...winter, endsOn: '02-28' }, { ...summer, startsOn: '03-01' }] },
      'INVALID_PERIODS',
    ],
    [
      'a visit that ends after the morning',
      withSummer({ morning: { from: '09:30', to: '12:00' } }),
      'INVALID_OPENING_HOURS',
    ],
    ['visits too close', withSummer({ slotStarts: ['10:00', '10:59'] }), 'INVALID_OPENING_HOURS'],
    ['times out of order', withSummer({ morning: { from: '13:00', to: '09:30' } }), 'INVALID_OPENING_HOURS'],
  ])('answers 400 and keeps the settings for %s', async (_case, settings, code) => {
    const { app, store } = setup();

    const response = await put(app, '/admin/calendar').send(settings);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code });
    expect(store.saveSettings).not.toHaveBeenCalled();
  });

  it.each([
    ['no periods field', { specialClosures: [] }],
    ['no special closures field', { periods: INITIAL_CALENDAR.periods }],
    ['periods that are not a list', { ...INITIAL_CALENDAR, periods: {} }],
    ['a period that is not an object', { ...INITIAL_CALENDAR, periods: [null] }],
    ['no name', withSummer({ name: undefined })],
    ['a blank name', withSummer({ name: '  ' })],
    ['a name too long', withSummer({ name: 'a'.repeat(101) })],
    ['a name with a NUL character', withSummer({ name: 'a\u0000' })],
    ['a name with half a surrogate pair', withSummer({ name: 'a\ud800' })],
    ['a start date that does not exist', withSummer({ startsOn: '06-31' })],
    ['an end date in another format', withSummer({ endsOn: '7/9' })],
    ['holidaysOnly that is not a boolean', withSummer({ holidaysOnly: 'no' })],
    ['no morning', withSummer({ morning: undefined })],
    ['a time that does not exist', withSummer({ afternoon: { from: '16:00', to: '24:00' } })],
    ['a time without the leading zero', withSummer({ morning: { from: '9:30', to: '13:00' } })],
    ['a period without visit starts', withSummer({ slotStarts: [] })],
    ['a visit start that does not exist', withSummer({ slotStarts: ['10:60'] })],
    ['no closing day field', withSummer({ closedWeekday: undefined })],
    ['a closing day out of the week', withSummer({ closedWeekday: 7 })],
    ['no exception month field', withSummer({ closedWeekdayExceptMonth: undefined })],
    ['an exception month out of the year', withSummer({ closedWeekdayExceptMonth: 13 })],
    ['a closure that does not exist', { ...INITIAL_CALENDAR, specialClosures: ['02-30'] }],
    ['a closure that is not a date', { ...INITIAL_CALENDAR, specialClosures: ['christmas'] }],
    ['a repeated closure', { ...INITIAL_CALENDAR, specialClosures: ['easter', 'easter'] }],
  ])('answers 400 INVALID_REQUEST for %s', async (_case, body) => {
    const { app, store } = setup();

    const response = await put(app, '/admin/calendar').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.saveSettings).not.toHaveBeenCalled();
  });

  it.each([
    ['is not JSON', 'application/json', '{'],
    ['is sent as text', 'text/plain', JSON.stringify(INITIAL_CALENDAR)],
  ])('answers 400 INVALID_REQUEST for a body that %s', async (_case, type, body) => {
    const { app, store } = setup();

    const response = await put(app, '/admin/calendar').set('Content-Type', type).send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.saveSettings).not.toHaveBeenCalled();
  });

  it('answers 413 and saves nothing for a body larger than 16 kB', async () => {
    const { app, store } = setup();

    // Valid settings apart from their size.
    const response = await put(app, '/admin/calendar').send({ ...INITIAL_CALENDAR, padding: 'a'.repeat(16 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.saveSettings).not.toHaveBeenCalled();
  });
});

describe('GET /admin/calendar/days', () => {
  it('answers 200 with the 31 days of July 2027, the Mondays closed', async () => {
    const response = await read(setup().app, '/admin/calendar/days?month=2027-07');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(31);
    expect(response.body[5]).toEqual({ day: '2027-07-06', slots: SUMMER });
    expect([5, 12, 19, 26].map((day) => response.body[day - 1].slots)).toEqual([[], [], [], []]);
  });

  it.each(['', '?month=2027-13', '?month=2027-7', '?month=0000-01', '?month=2027-07&month=2027-08'])(
    'answers 400 for the query "%s"',
    async (query) => {
      const response = await read(setup().app, `/admin/calendar/days${query}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    },
  );
});

describe('PUT /admin/calendar/days/{day}', () => {
  it.each([
    ['closes Tuesday 6 July 2027', '2027-07-06', false, []],
    ['opens Monday 5 July 2027', '2027-07-05', true, SUMMER],
    ['opens 25 December 2027', '2027-12-25', true, ['10:00', '16:00']],
  ])('answers 204 and %s', async (_case, day, open, slots) => {
    const { app } = setup();

    const response = await put(app, `/admin/calendar/days/${day}`).send({ open });

    expect(response.status).toBe(204);
    await expect(slotsOf(app, day)).resolves.toEqual(slots);
  });

  it.each([
    ['a day that does not exist', '2027-02-30', { open: false }],
    ['29 February of a common year', '2027-02-29', { open: false }],
    ['a month that does not exist', '2027-13-01', { open: false }],
    ['a day in another format', '6-7-2027', { open: false }],
    ['the year zero', '0000-01-01', { open: false }],
    ['no open field', '2027-07-06', {}],
    ['open as text', '2027-07-06', { open: 'false' }],
  ])('answers 400 and changes nothing for %s', async (_case, day, body) => {
    const { app, store } = setup();

    const response = await put(app, `/admin/calendar/days/${day}`).send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.saveDay).not.toHaveBeenCalled();
    expect(store.deleteDay).not.toHaveBeenCalled();
  });
});

const ENDPOINTS = [
  ['get', '/admin/calendar'],
  ['put', '/admin/calendar'],
  ['get', '/admin/calendar/days?month=2027-07'],
  ['put', '/admin/calendar/days/2027-07-06'],
] as const;

describe('the calendar is reserved to the administrator', () => {
  it.each(ENDPOINTS)('%s %s answers 401 without a session and does nothing', async (method, path) => {
    const { app, store } = setup();

    const response = await request(app)[method](path).send({ open: false });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
    Object.values(store).forEach((call) => expect(call).not.toHaveBeenCalled());
  });

  it.each(ENDPOINTS)('%s %s answers 403 to another role and does nothing', async (method, path) => {
    const { app, store } = setup('operator');

    const response = await request(app)[method](path).set('Cookie', COOKIE).send({ open: false });

    expect(response.status).toBe(403);
    Object.values(store).forEach((call) => expect(call).not.toHaveBeenCalled());
  });
});

describe('calendar documentation', () => {
  it.each([
    ['/admin/calendar', 'get', ['200', '401', '403', '500']],
    ['/admin/calendar', 'put', ['204', '400', '401', '403', '409', '413', '415', '500']],
    ['/admin/calendar/days', 'get', ['200', '400', '401', '403', '500']],
    ['/admin/calendar/days/{day}', 'put', ['204', '400', '401', '403', '409', '413', '415', '500']],
  ] as const)('describes %s %s with all its answers', (path, method, codes) => {
    const operations: Record<string, { responses: object }> = openApiDocument.paths[path];

    expect(Object.keys(operations[method].responses).sort()).toEqual(codes);
  });
});
