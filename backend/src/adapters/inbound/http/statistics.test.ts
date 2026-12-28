import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import type { StatisticsBooking } from '../../../domain/statistics';
import type { AccessStore } from '../../../ports/accessStore';
import type { StatisticsReader } from '../../../ports/statisticsReader';
import { createApp } from './app';
import { openApiDocument } from './openapi';

const PATH = '/admin/statistics';

const bookings: StatisticsBooking[] = [
  {
    month: '2027-01',
    language: 'it',
    guide: { id: 7, firstName: 'Maria', lastName: 'Rossi' },
    lines: [
      { tariff: 'full', participants: 3 },
      { tariff: 'reduced', participants: 1 },
    ],
    total: 4600,
  },
  {
    month: '2027-01',
    language: 'en',
    guide: { id: 9, firstName: 'Luca', lastName: 'Toscano' },
    lines: [{ tariff: 'school', participants: 12 }],
    total: 9600,
  },
];

let errors: jest.SpyInstance;

beforeEach(() => {
  errors = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => errors.mockRestore());

function setup(role: Role = 'admin') {
  const statistics: jest.Mocked<StatisticsReader> = { findConfirmed: jest.fn().mockResolvedValue(bookings) };
  const accessStore: jest.Mocked<AccessStore> = {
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
  // The statistics use no other store.
  const app = createApp({
    database: { ping: async () => {} },
    accessStore,
    calendarStore: { getSettings: jest.fn(), saveSettings: jest.fn(), findDays: jest.fn(), saveDay: jest.fn(), deleteDay: jest.fn() },
    guideStore: { findAll: jest.fn(), create: jest.fn(), update: jest.fn(), setActive: jest.fn() },
    pricesAndLimitsStore: { get: jest.fn(), save: jest.fn() },
    bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() },
    bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() },
    inTransaction: jest.fn(),
    statisticsReader: statistics,
  });
  const get = (query = 'from=2027-01-01&to=2027-01-31', cookie = 'session=token') =>
    request(app).get(`${PATH}?${query}`).set('Cookie', cookie);
  return { get, statistics };
}

describe('the statistics', () => {
  it('answers 200 with the totals of the period and nothing else, not cached', async () => {
    const { get, statistics } = setup();

    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(statistics.findConfirmed).toHaveBeenCalledWith('2027-01-01', '2027-01-31');
    expect(response.body).toEqual({
      visitors: 16,
      bookings: 2,
      revenue: 14200,
      months: [{ month: '2027-01', visitors: 16 }],
      languages: [
        { language: 'it', visits: 1 },
        { language: 'en', visits: 1 },
        { language: 'es', visits: 0 },
        { language: 'fr', visits: 0 },
        { language: 'de', visits: 0 },
      ],
      tariffs: [
        { tariff: 'full', people: 3 },
        { tariff: 'reduced', people: 1 },
        { tariff: 'youth', people: 0 },
        { tariff: 'school', people: 12 },
        { tariff: 'free', people: 0 },
      ],
      guides: [
        { id: 7, firstName: 'Maria', lastName: 'Rossi', visits: 1 },
        { id: 9, firstName: 'Luca', lastName: 'Toscano', visits: 1 },
      ],
    });
  });

  it.each([
    ['without dates', ''],
    ['without the start', 'to=2027-01-31'],
    ['without the end', 'from=2027-01-01'],
    ['with a text that is not a date', 'from=yesterday&to=2027-01-31'],
    ['with a date that does not exist', 'from=2027-02-30&to=2027-03-31'],
    ['with a date written twice', 'from=2027-01-01&from=2027-01-02&to=2027-01-31'],
    ['with the end before the start', 'from=2027-01-31&to=2027-01-01'],
    ['with a period longer than five years', 'from=2027-01-01&to=2032-01-01'],
  ])('answers 400 %s, without reading anything', async (_case, query) => {
    const { get, statistics } = setup();

    const response = await get(query);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(statistics.findConfirmed).not.toHaveBeenCalled();
  });

  it.each([
    ['401 without a session', 'admin' as const, '', 401, 'UNAUTHENTICATED'],
    ['403 to the operator', 'operator' as const, 'session=token', 403, 'FORBIDDEN'],
  ])('answers %s, without reading anything', async (_case, role, cookie, status, code) => {
    const { get, statistics } = setup(role);

    const response = await get(undefined, cookie);

    expect(response.status).toBe(status);
    expect(response.body).toEqual({ code });
    expect(statistics.findConfirmed).not.toHaveBeenCalled();
  });

  it('answers 500 without the reason when the database fails', async () => {
    const { get, statistics } = setup();
    statistics.findConfirmed.mockRejectedValue(new Error('relation "bookings" does not exist'));

    const response = await get();

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
  });

  it('is described in Swagger, protected by the session, with every answer', () => {
    const { get } = openApiDocument.paths[PATH];

    expect(get.security).toEqual([{ session: [] }]);
    expect(get.parameters.map(({ name, required }) => [name, required])).toEqual([
      ['from', true],
      ['to', true],
    ]);
    expect(Object.keys(get.responses).sort()).toEqual(['200', '400', '401', '403', '500']);
  });
});
