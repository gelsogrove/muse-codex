import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import { INITIAL_PRICES, priceBooking } from '../../../domain/pricing';
import type { AccessStore } from '../../../ports/accessStore';
import type { BookingDetail, BookingReader, BookingRow } from '../../../ports/bookingReader';
import { createApp } from './app';

let logs: jest.SpyInstance[];

beforeEach(() => {
  logs = (['error', 'log', 'warn', 'info'] as const).map((level) =>
    jest.spyOn(console, level).mockImplementation(() => {}),
  );
});

afterEach(() => jest.restoreAllMocks());

const written = () => JSON.stringify(logs.flatMap((log) => log.mock.calls));

const row: BookingRow = {
  id: 41,
  start: '10:00',
  contactName: 'Anna Prova',
  language: 'it',
  guide: { firstName: 'Maria', lastName: 'Rossi' },
  lines: priceBooking({ full: 3, disability: 1 }, INITIAL_PRICES),
  total: 4100,
};

const { contactName, ...visit } = row;
const detail: BookingDetail = {
  ...visit,
  guide: { id: 7, firstName: 'Maria', lastName: 'Rossi' },
  day: '2027-01-12',
  contact: { name: contactName, email: 'anna@example.com', phone: '+39 000 0000000' },
  code: '7K3M-9QXT-2BFW',
  paidOn: '2026-12-26',
};

/** A logged in user, and a fake reader of one booking. */
function setup(role: Role = 'admin') {
  const reader: jest.Mocked<BookingReader> = {
    findByDay: jest.fn().mockResolvedValue([row]),
    findById: jest.fn(async (id) => (id === detail.id ? detail : undefined)),
    findIdByRequestId: jest.fn(),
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
  // Only the reader is reached: no calendar, so a day closed afterwards shows its bookings too.
  const app = createApp({
    database: { ping: async () => {} },
    accessStore,
    calendarStore: { getSettings: jest.fn(), saveSettings: jest.fn(), findDays: jest.fn(), saveDay: jest.fn(), deleteDay: jest.fn() },
    guideStore: { findAll: jest.fn(), create: jest.fn(), update: jest.fn(), setActive: jest.fn() },
    pricesAndLimitsStore: { get: jest.fn(), save: jest.fn() },
    bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() },
    bookingReader: reader,
    inTransaction: jest.fn(),
  });
  const get = (path: string) => request(app).get(path).set('Cookie', 'session=token');
  return { app, get, reader };
}

describe('GET /admin/bookings', () => {
  it('answers 200 with the bookings of the day, without contacts, tariffs or code, and forbids caching', async () => {
    const { get, reader } = setup();

    const response = await get('/admin/bookings?day=2027-01-12');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(reader.findByDay).toHaveBeenCalledWith('2027-01-12');
    expect(response.body).toStrictEqual([
      {
        id: 41,
        start: '10:00',
        contactName: 'Anna Prova',
        participants: 4,
        guide: { firstName: 'Maria', lastName: 'Rossi' },
        language: 'it',
        total: 4100,
      },
    ]);
  });

  it.each([
    ['no day', ''],
    ['a day that does not exist', '?day=2027-02-30'],
    ['a text', '?day=domani'],
    ['two days', '?day=2027-01-12&day=2027-01-13'],
  ])('answers 400 to %s', async (_case, query) => {
    const { get, reader } = setup();

    const response = await get(`/admin/bookings${query}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(reader.findByDay).not.toHaveBeenCalled();
  });
});

describe('GET /admin/bookings/:id', () => {
  it('answers 200 with the booking and its payment, and forbids caching', async () => {
    const response = await setup().get('/admin/bookings/41');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toStrictEqual({
      id: 41,
      day: '2027-01-12',
      start: '10:00',
      participants: 4,
      contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
      guide: { id: 7, firstName: 'Maria', lastName: 'Rossi' },
      language: 'it',
      code: '7K3M-9QXT-2BFW',
      payment: {
        status: 'paid',
        paidOn: '2026-12-26',
        tickets: [
          { tariff: 'full', people: 3, price: 700, amount: 2100 },
          { tariff: 'disability', people: 1, price: 0, amount: 0 },
        ],
        guideFee: { people: 4, price: 500, amount: 2000 },
        total: 4100,
      },
    });
  });

  it('answers 404 for a number that no booking has', async () => {
    const response = await setup().get('/admin/bookings/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'BOOKING_NOT_FOUND' });
  });

  it.each(['0', 'abc', '1.5', '-1', '2147483648'])('answers 400 to the number %s', async (id) => {
    const { get, reader } = setup();

    const response = await get(`/admin/bookings/${id}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(reader.findById).not.toHaveBeenCalled();
  });
});

describe('the bookings of the administrator', () => {
  const PATHS = ['/admin/bookings?day=2027-01-12', '/admin/bookings/41'];

  it.each(PATHS)('%s answers 401 without a session and reads nothing', async (path) => {
    const { app, reader } = setup();

    const response = await request(app).get(path);

    expect(response.status).toBe(401);
    expect(reader.findByDay).not.toHaveBeenCalled();
    expect(reader.findById).not.toHaveBeenCalled();
  });

  it.each(PATHS)('%s answers 403 to another role and reads nothing', async (path) => {
    const { get, reader } = setup('operator');

    const response = await get(path);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'FORBIDDEN' });
    expect(reader.findByDay).not.toHaveBeenCalled();
    expect(reader.findById).not.toHaveBeenCalled();
  });

  it('writes no contact, tariff or code in the logs', async () => {
    const { get, reader } = setup();
    await get('/admin/bookings?day=2027-01-12');
    await get('/admin/bookings/41');
    await get('/admin/bookings/999');
    reader.findById.mockRejectedValueOnce(new Error('connection lost'));
    const failed = await get('/admin/bookings/41');

    expect(failed.body).toEqual({ code: 'INTERNAL_ERROR' });
    for (const secret of ['Anna Prova', 'anna@example.com', '000 0000000', 'disability', '7K3M-9QXT-2BFW']) {
      expect(written()).not.toContain(secret);
    }
  });
});
