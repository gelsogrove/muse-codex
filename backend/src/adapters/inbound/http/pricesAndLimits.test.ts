import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import { INITIAL_PRICES_AND_LIMITS, type PricesAndLimits } from '../../../domain/pricesAndLimits';
import type { AccessStore } from '../../../ports/accessStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { GuideStore } from '../../../ports/guideStore';
import type { PricesAndLimitsStore } from '../../../ports/pricesAndLimitsStore';
import { createApp } from './app';
import { openApiDocument } from './openapi';

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

const COOKIE = 'session=token';
const PATH = '/admin/prices-and-limits';

/** A logged in user, and a fake store that keeps the configuration in memory. */
function setup(role: Role = 'admin') {
  let configuration: PricesAndLimits = INITIAL_PRICES_AND_LIMITS;
  const store: jest.Mocked<PricesAndLimitsStore> = {
    get: jest.fn(async () => configuration),
    save: jest.fn(async (saved: PricesAndLimits) => void (configuration = saved)),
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
  const calendarStore: CalendarStore = {
    getSettings: jest.fn(),
    saveSettings: jest.fn(),
    findDays: jest.fn(),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
  const guideStore: GuideStore = { findAll: jest.fn(), create: jest.fn(), update: jest.fn(), setActive: jest.fn() };
  const app = createApp({
    database: { ping: async () => {} },
    accessStore,
    calendarStore,
    guideStore,
    pricesAndLimitsStore: store,
    bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() },
    bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() },
    inTransaction: jest.fn(),
  });
  return { app, store };
}

type App = ReturnType<typeof setup>['app'];

const read = (app: App) => request(app).get(PATH).set('Cookie', COOKIE);
const put = (app: App) => request(app).put(PATH).set('Cookie', COOKIE);

const { prices, groupLimits } = INITIAL_PRICES_AND_LIMITS;
const withPrices = (change: object) => ({ ...INITIAL_PRICES_AND_LIMITS, prices: { ...prices, ...change } });
const withLimits = (change: object) => ({ ...INITIAL_PRICES_AND_LIMITS, groupLimits: { ...groupLimits, ...change } });
const withVisits = (maxSimultaneousVisits: unknown) => ({ ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits });

/** As text, for the numbers that JSON.stringify would change. */
const rawFull = (value: string) => JSON.stringify(withPrices({ full: 'VALUE' })).replace('"VALUE"', value);

describe('GET /admin/prices-and-limits', () => {
  it('answers 200 with the initial values when nobody has saved them', async () => {
    const response = await read(setup().app);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      prices: { full: 700, reduced: 500, youth: 400, school: 300, guideFee: 500 },
      groupLimits: { min: 1, max: 16 },
      maxSimultaneousVisits: null,
      slotCapacity: 50,
    });
  });
});

describe('PUT /admin/prices-and-limits', () => {
  it('answers 204, and the next reads give the new values', async () => {
    const { app } = setup();
    const configuration = { ...withPrices({ full: 750 }), groupLimits: { min: 4, max: 20 }, maxSimultaneousVisits: 2 };

    await put(app).send(configuration).expect(204);

    expect((await read(app)).body).toEqual(configuration);
  });

  it('removes the limit of simultaneous visits with null', async () => {
    const { app } = setup();
    await put(app).send(withVisits(2)).expect(204);

    await put(app).send(withVisits(null)).expect(204);

    expect((await read(app)).body.maxSimultaneousVisits).toBeNull();
  });

  it('accepts the extreme values', async () => {
    const configuration = {
      ...withPrices({ full: 0, reduced: 10_000 }),
      groupLimits: { min: 100, max: 100 },
      maxSimultaneousVisits: 100,
    };

    await put(setup().app).send(configuration).expect(204);
  });

  it('accepts the lowest limits', async () => {
    await put(setup().app)
      .send({ ...withLimits({ min: 1, max: 1 }), maxSimultaneousVisits: 1 })
      .expect(204);
  });

  it('stores only the known fields', async () => {
    const { app, store } = setup();

    await put(app)
      .send({ ...withPrices({ extra: 1 }), groupLimits: { ...groupLimits, extra: 2 }, other: 3 })
      .expect(204);

    expect(store.save.mock.calls).toStrictEqual([[INITIAL_PRICES_AND_LIMITS]]);
  });

  it.each(['full', 'reduced', 'youth', 'school', 'guideFee'])('refuses a negative %s', async (name) => {
    const { app, store } = setup();

    const response = await put(app).send(withPrices({ [name]: -1 }));

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.save).not.toHaveBeenCalled();
  });

  it.each(['7.5', '"700"', '1e999', '-0', 'true', '10001', 'null', '[700]'])('refuses the price %s', async (value) => {
    const { app, store } = setup();

    const response = await put(app).set('Content-Type', 'application/json').send(rawFull(value));

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.save).not.toHaveBeenCalled();
  });

  it.each([0, -1, 2.5, 101, '4', true, null])('refuses %j as a limit', async (value) => {
    const { app, store } = setup();

    await put(app).send(withLimits({ min: value })).expect(400, { code: 'INVALID_REQUEST' });
    await put(app).send(withLimits({ max: value })).expect(400, { code: 'INVALID_REQUEST' });

    expect(store.save).not.toHaveBeenCalled();
  });

  it.each([0, -1, 2.5, 101, '2', true])('refuses %j as a limit of simultaneous visits', async (value) => {
    const { app, store } = setup();

    await put(app).send(withVisits(value)).expect(400, { code: 'INVALID_REQUEST' });

    expect(store.save).not.toHaveBeenCalled();
  });

  it.each([
    ['no prices', { ...INITIAL_PRICES_AND_LIMITS, prices: undefined }],
    ['a missing price', withPrices({ school: undefined })],
    ['no group limits', { ...INITIAL_PRICES_AND_LIMITS, groupLimits: undefined }],
    ['a missing minimum', withLimits({ min: undefined })],
    ['no limit of simultaneous visits, not even null', { prices, groupLimits, slotCapacity: 50 }],
    ['a list', []],
  ])('refuses a body with %s', async (_case, body) => {
    const { app, store } = setup();

    await put(app).send(body).expect(400, { code: 'INVALID_REQUEST' });

    expect(store.save).not.toHaveBeenCalled();
  });

  it('refuses a body that is not JSON', async () => {
    const { app, store } = setup();

    await put(app).set('Content-Type', 'application/json').send('{').expect(400, { code: 'INVALID_REQUEST' });

    expect(store.save).not.toHaveBeenCalled();
  });

  it('refuses a body that is too large', async () => {
    const { app, store } = setup();

    await put(app)
      .send({ ...INITIAL_PRICES_AND_LIMITS, other: 'x'.repeat(3000) })
      .expect(413, { code: 'INVALID_REQUEST' });

    expect(store.save).not.toHaveBeenCalled();
  });

  it('answers 400 INVALID_GROUP_LIMITS to a minimum higher than the maximum', async () => {
    const { app, store } = setup();

    await put(app)
      .send(withLimits({ min: 10, max: 8 }))
      .expect(400, { code: 'INVALID_GROUP_LIMITS' });

    expect(store.save).not.toHaveBeenCalled();
  });
});

describe('PUT /admin/prices-and-limits, capacity of a slot', () => {
  const withCapacity = (slotCapacity: unknown) => ({ ...INITIAL_PRICES_AND_LIMITS, slotCapacity });

  it.each([1, 999])('saves %i, also below the maximum of a group', async (slotCapacity) => {
    const { app } = setup();

    await put(app).send(withCapacity(slotCapacity)).expect(204);

    expect((await read(app)).body.slotCapacity).toBe(slotCapacity);
  });

  it.each([0, -1, 2.5, 1000, '50', true, null, undefined])('refuses %j', async (value) => {
    const { app, store } = setup();

    await put(app).send(withCapacity(value)).expect(400, { code: 'INVALID_REQUEST' });

    expect(store.save).not.toHaveBeenCalled();
  });
});

describe('access to prices and limits', () => {
  it('answers 401 without a session and changes nothing', async () => {
    const { app, store } = setup();

    await request(app).get(PATH).expect(401, { code: 'UNAUTHENTICATED' });
    await request(app).put(PATH).send(INITIAL_PRICES_AND_LIMITS).expect(401, { code: 'UNAUTHENTICATED' });

    expect(store.save).not.toHaveBeenCalled();
  });

  it('answers 403 to a user who is not an administrator and changes nothing', async () => {
    const { app, store } = setup('operator');

    await read(app).expect(403, { code: 'FORBIDDEN' });
    await put(app).send(INITIAL_PRICES_AND_LIMITS).expect(403, { code: 'FORBIDDEN' });

    expect(store.get).not.toHaveBeenCalled();
    expect(store.save).not.toHaveBeenCalled();
  });

  it('is documented with all its answers', () => {
    const path = openApiDocument.paths['/admin/prices-and-limits'];

    expect(Object.keys(path.get.responses)).toEqual(['200', '401', '403', '500']);
    expect(Object.keys(path.put.responses)).toEqual(['204', '400', '401', '403', '413', '415', '500']);
  });
});
