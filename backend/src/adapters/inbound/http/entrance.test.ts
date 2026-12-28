import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import type { AccessStore } from '../../../ports/accessStore';
import type { EntranceBooking, EntranceStore } from '../../../ports/entranceStore';
import { createPostgresEntranceStore } from '../../outbound/postgres/postgresEntranceStore';
import { createApp } from './app';
import { openApiDocument } from './openapi';

/** Tuesday 12 January 2027, 10:00 in Rossano. */
const NOW = new Date('2027-01-12T09:00:00Z');
const CHECKS = '/operator/entrance-checks';
const ENTRANCES = '/operator/entrances';
const PATHS = [CHECKS, ENTRANCES];
const CODE = '7K3M-9QXT-2BFW';
/** As an operator may write it. */
const TYPED = '7k3m 9qxt 2bfw';

const booking: EntranceBooking = {
  id: 41,
  day: '2027-01-12',
  start: '10:00',
  cancelled: false,
  enteredAt: null,
  contactName: 'Anna Verdi',
  lines: [{ participants: 4 }, { participants: 2 }],
  guide: { firstName: 'Luca', lastName: 'Toscano' },
};

let errors: jest.SpyInstance;
let logs: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'setTimeout'], now: NOW });
  errors = jest.spyOn(console, 'error').mockImplementation(() => {});
  logs = jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  errors.mockRestore();
  logs.mockRestore();
});

/** Everything written on the console. */
const written = () => JSON.stringify([...errors.mock.calls, ...logs.mock.calls]);

/** A store with one booking, recorded once as the database does. */
function memoryStore(saved: EntranceBooking = booking): jest.Mocked<EntranceStore> {
  let enteredAt = saved.enteredAt;
  return {
    findByCode: jest.fn(async (code: string) => (code === CODE ? { ...saved, enteredAt } : undefined)),
    register: jest.fn(async (_booking, at: Date) => {
      if (enteredAt) {
        return false;
      }
      enteredAt = at;
      return true;
    }),
  };
}

function setup({ entrances = memoryStore() as EntranceStore, role = 'operator' as Role } = {}) {
  const accessStore: jest.Mocked<AccessStore> = {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(async (tokenHash: string) =>
      tokenHash === hashToken('token')
        ? { username: 'oscar', role, expiresAt: new Date(NOW.getTime() + 60_000) }
        : undefined,
    ),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
  // The entrance uses no other store.
  const app = createApp({
    database: { ping: async () => {} },
    accessStore,
    calendarStore: { getSettings: jest.fn(), saveSettings: jest.fn(), findDays: jest.fn(), saveDay: jest.fn(), deleteDay: jest.fn() },
    guideStore: { findAll: jest.fn(), create: jest.fn(), update: jest.fn(), setActive: jest.fn() },
    pricesAndLimitsStore: { get: jest.fn(), save: jest.fn() },
    bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() },
    bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() },
    inTransaction: jest.fn(),
    entranceStore: entrances,
  });
  return (path: string, body: object | string = { code: TYPED }, cookie = 'session=token') =>
    request(app).post(path).set('Cookie', cookie).set('Content-Type', 'application/json').send(body);
}

describe('checking an entrance', () => {
  it('answers 200 with the group that can get in, and records nothing', async () => {
    const entrances = memoryStore();

    const response = await setup({ entrances })(CHECKS);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      start: '10:00',
      contactName: 'Anna Verdi',
      participants: 6,
      guide: { firstName: 'Luca', lastName: 'Toscano' },
    });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(entrances.register).not.toHaveBeenCalled();
  });

  it('answers a null guide for a visit without one', async () => {
    const response = await setup({ entrances: memoryStore({ ...booking, guide: null }) })(CHECKS);

    expect(response.body.guide).toBeNull();
  });
});

describe('registering an entrance', () => {
  it('answers 204 and logs the number of the booking and the operator only', async () => {
    const response = await setup()(ENTRANCES);

    expect(response.status).toBe(204);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(logs.mock.calls).toEqual([['Entrance registered: 41 by oscar']]);
    expect(errors).not.toHaveBeenCalled();
  });

  it('lets one group in once, even with two requests together', async () => {
    const send = setup();

    const responses = await Promise.all([send(ENTRANCES), send(ENTRANCES)]);

    expect(responses.map(({ status }) => status).sort()).toEqual([204, 409]);
    expect(responses.find(({ status }) => status === 409)?.body).toEqual({
      code: 'ALREADY_ENTERED',
      enteredOn: '2027-01-12',
      enteredAt: '10:00',
    });
  });
});

describe.each(PATHS)('refusals of POST %s', (path) => {
  it.each<[string, EntranceBooking, number, object]>([
    ['a cancelled booking', { ...booking, cancelled: true }, 409, { code: 'BOOKING_CANCELLED' }],
    [
      'a group already in',
      { ...booking, enteredAt: new Date('2027-01-12T10:28:00Z') },
      409,
      { code: 'ALREADY_ENTERED', enteredOn: '2027-01-12', enteredAt: '11:28' },
    ],
    [
      'a booking of another day',
      { ...booking, day: '2027-01-13' },
      409,
      { code: 'ENTRANCE_OTHER_DAY', day: '2027-01-13', start: '10:00' },
    ],
    [
      'a booking of another time',
      { ...booking, start: '15:00' },
      409,
      { code: 'ENTRANCE_OTHER_TIME', day: '2027-01-12', start: '15:00' },
    ],
  ])('answers to %s with its reason and nothing of the visitor', async (_case, saved, status, body) => {
    const entrances = memoryStore(saved);

    const response = await setup({ entrances })(path);

    expect(response.status).toBe(status);
    expect(response.body).toStrictEqual(body);
    expect(entrances.register).not.toHaveBeenCalled();
    expect(errors.mock.calls).toEqual([['Request refused:', `${(body as { code: string }).code} by oscar`]]);
    expect(logs).not.toHaveBeenCalled();
  });

  it('answers 404 to a code that no booking has', async () => {
    const response = await setup()(path, { code: '0000-0000-0000' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'BOOKING_NOT_FOUND' });
    expect(errors.mock.calls).toEqual([['Request refused:', 'BOOKING_NOT_FOUND by oscar']]);
    expect(written()).not.toContain('0000');
  });

  it.each([
    ['no code', {}],
    ['a code that is not a text', { code: 123456789012 }],
    ['something that is not a code', { code: 'https://example.com' }],
    ['a list', [CODE]],
    ['a body that is not JSON', `{"code": "${CODE}"`],
  ])('answers 400 to %s and reads no booking', async (_case, body) => {
    const entrances = memoryStore();

    const response = await setup({ entrances })(path, body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(entrances.findByCode).not.toHaveBeenCalled();
    expect(written()).not.toContain(CODE);
  });

  it('answers 413 to a body over 1 KB', async () => {
    const response = await setup()(path, { code: CODE, more: 'a'.repeat(1100) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
  });

  it.each([
    ['without a session', '', 'operator' as Role, 401, 'UNAUTHENTICATED'],
    ['of an administrator', 'session=token', 'admin' as Role, 403, 'FORBIDDEN'],
  ])('refuses a request %s before reading any booking', async (_case, cookie, role, status, code) => {
    const entrances = memoryStore();

    const response = await setup({ entrances, role })(path, { code: TYPED }, cookie);

    expect(response.status).toBe(status);
    expect(response.body).toEqual({ code });
    // Nobody has been recognised as an operator: no name to write.
    expect(errors.mock.calls).toEqual([['Request refused:', code]]);
    expect(entrances.findByCode).not.toHaveBeenCalled();
    expect(entrances.register).not.toHaveBeenCalled();
  });

  it('answers 500 and keeps the code out of the log when the database fails', async () => {
    const query = jest
      .fn()
      .mockRejectedValue(Object.assign(new Error(`Key (code)=(${CODE}) Anna Verdi`), { code: '57P01' }));
    const entrances = createPostgresEntranceStore({ query });

    const response = await setup({ entrances })(path);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
    expect(errors.mock.calls).toEqual([['Request failed:', 'Booking not saved: 57P01']]);
    expect(logs).not.toHaveBeenCalled();
  });
});

describe('the entrance in Swagger', () => {
  it.each(PATHS)('describes POST %s, protected by the session', (path) => {
    const operation = openApiDocument.paths[path as '/operator/entrances'].post;

    expect(operation.security).toEqual([{ session: [] }]);
    expect(Object.keys(operation.responses)).toEqual(
      expect.arrayContaining(['400', '401', '403', '404', '409', '413', '415', '500']),
    );
  });
});
