import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import { INITIAL_CALENDAR } from '../../../domain/calendar';
import { INITIAL_PRICES_AND_LIMITS } from '../../../domain/pricesAndLimits';
import type { AccessStore } from '../../../ports/accessStore';
import type { BookingReader } from '../../../ports/bookingReader';
import type { BookingStore, SavedBooking } from '../../../ports/bookingStore';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import { createApp } from './app';
import { openApiDocument } from './openapi';

let logs: jest.SpyInstance[];

// Only the date is faked: Tuesday 12 January 2027, 09:00 in Rossano.
beforeEach(() => {
  jest.useFakeTimers({
    now: new Date('2027-01-12T08:00:00Z'),
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'nextTick', 'queueMicrotask', 'hrtime', 'performance'],
  });
  logs = (['error', 'log', 'warn', 'info'] as const).map((level) =>
    jest.spyOn(console, level).mockImplementation(() => {}),
  );
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const written = () => JSON.stringify(logs.flatMap((log) => log.mock.calls));
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** 20 pupils without a guide, above the initial maximum of 16. */
const school = {
  requestId: '3f8b2c1a-5d4e-4f6a-9b7c-8d9e0f1a2b3c',
  day: '2027-01-12',
  start: '10:00',
  participants: { school: 20 },
  contact: { name: 'Scuola Esempio', email: 'scuola@example.com', phone: '+39 000 0000000' },
  total: 6000,
  confirmed: true,
};

/** A logged in user, fake stores that keep what is saved, and a fake mail service. */
function setup(role: Role = 'admin', slotCapacity = INITIAL_PRICES_AND_LIMITS.slotCapacity) {
  const saved = new Map<string, SavedBooking>();
  const bookingStore: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn(async (requestId) => saved.get(requestId)),
    findConfirmed: jest.fn().mockResolvedValue([]),
    create: jest.fn(async (booking) => void saved.set(booking.requestId, { ...booking, guideName: null })),
  };
  const bookingReader: jest.Mocked<BookingReader> = {
    findByDay: jest.fn(),
    findById: jest.fn(),
    findIdByRequestId: jest.fn(async (requestId) => (saved.has(requestId) ? 43 : undefined)),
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
  const calendarStore = {
    getSettings: jest.fn().mockResolvedValue(INITIAL_CALENDAR),
    saveSettings: jest.fn(),
    findDays: jest.fn().mockResolvedValue([]),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
  const guideStore = {
    findAll: jest.fn().mockResolvedValue([]),
    create: jest.fn(),
    update: jest.fn(),
    setActive: jest.fn(),
  };
  const pricesAndLimitsStore = {
    get: jest.fn().mockResolvedValue({ ...INITIAL_PRICES_AND_LIMITS, slotCapacity }),
    save: jest.fn(),
  };
  const changes = { findById: jest.fn(), cancel: jest.fn() };
  const edits = { findById: jest.fn(), update: jest.fn() };
  const inTransaction: InTransaction<ChangeStores> = (work) =>
    work({ bookings: bookingStore, calendar: calendarStore, guides: guideStore, pricesAndLimits: pricesAndLimitsStore, changes, edits, reassignments: { findByGuide: jest.fn(), setGuide: jest.fn() } });
  const mailer = { send: jest.fn(async () => {}) };
  const app = createApp({
    database: { ping: async () => {} },
    accessStore,
    calendarStore,
    guideStore,
    pricesAndLimitsStore,
    bookingStore,
    bookingReader,
    inTransaction,
    mailer,
  });
  const post = (body: object) => request(app).post('/admin/bookings').set('Cookie', 'session=token').send(body);
  const get = (path: string) => request(app).get(path).set('Cookie', 'session=token');
  return { app, post, get, bookingStore, mailer };
}

describe('POST /admin/bookings', () => {
  it('answers 201 with the number only, forbids caching and sends the email', async () => {
    const { post, bookingStore, mailer } = setup();

    const response = await post(school);
    await settle();

    expect(response.status).toBe(201);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toStrictEqual({ id: 43 });
    expect(bookingStore.create).toHaveBeenCalledWith(expect.objectContaining({ total: 6000, contact: school.contact }));
    expect(mailer.send).toHaveBeenCalledTimes(1);
  });

  it('answers 200 with the same number to the same request, saved and confirmed once', async () => {
    const { post, bookingStore, mailer } = setup();
    await post(school);

    const response = await post(school);
    await settle();

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ id: 43 });
    expect(bookingStore.create).toHaveBeenCalledTimes(1);
    expect(mailer.send).toHaveBeenCalledTimes(1);
  });

  it('saves a booking with an empty email, and sends and logs nothing', async () => {
    const { post, bookingStore, mailer } = setup();

    const response = await post({ ...school, contact: { ...school.contact, email: '' } });
    await settle();

    expect(response.status).toBe(201);
    expect(bookingStore.create).toHaveBeenCalledWith(
      expect.objectContaining({ contact: { ...school.contact, email: '' } }),
    );
    expect(mailer.send).not.toHaveBeenCalled();
    expect(written()).toBe('[]');
  });

  it('accepts 999 people of a tariff once confirmed', async () => {
    const response = await setup('admin', 999).post({ ...school, participants: { school: 999 }, total: 299_700 });

    expect(response.status).toBe(201);
  });

  it.each([false, 'true', 1, null, undefined])('does not take %j as a confirmation', async (confirmed) => {
    const { post, bookingStore } = setup();

    const response = await post({ ...school, confirmed });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'GROUP_SIZE_OUT_OF_LIMITS' });
    expect(bookingStore.create).not.toHaveBeenCalled();
  });

  it.each([
    ['nobody', { participants: {} }],
    ['zero people', { participants: { school: 0 } }],
    ['a negative number', { participants: { school: 20, full: -1 } }],
    ['a decimal number', { participants: { school: 1.5 } }],
    ['a number as text', { participants: { school: '20' } }],
    ['more than 999 of a tariff', { participants: { school: 1000 } }],
    ['an unknown tariff', { participants: { school: 20, senior: 1 } }],
    ['a list', { participants: [20] }],
    ['no email field', { contact: { name: 'Scuola Esempio', phone: '000 0000000' } }],
    ['a null email', { contact: { ...school.contact, email: null } }],
    ['a wrong email', { contact: { ...school.contact, email: 'scuola' } }],
    ['no name', { contact: { ...school.contact, name: ' ' } }],
    ['no phone', { contact: { ...school.contact, phone: '' } }],
    ['a guide without a language', { guideId: 7 }],
    ['a request that is not a UUID', { requestId: 'mine' }],
    ['a day that does not exist', { day: '2027-02-30' }],
    ['no total', { total: undefined }],
  ])('answers 400 to %s, even with the confirmation', async (_case, change) => {
    const { post, bookingStore } = setup();

    const response = await post({ ...school, ...change });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(bookingStore.create).not.toHaveBeenCalled();
  });

  it.each([
    ['a day gone by', { day: '2027-01-11' }, 'SLOT_NOT_AVAILABLE'],
    ['a guide who is not free', { guideId: 7, language: 'it', total: 16000 }, 'GUIDE_NOT_AVAILABLE'],
    ['a total of other prices', { total: 1 }, 'TOTAL_CHANGED'],
  ])('answers 409 to %s', async (_case, change, code) => {
    const response = await setup().post({ ...school, ...change });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code });
  });

  it('writes no contact, tariff or total in the logs of a refusal', async () => {
    await setup().post({ ...school, participants: { disability: 1 }, total: 1 });

    for (const secret of ['Scuola Esempio', 'scuola@example.com', '000 0000000', 'disability']) {
      expect(written()).not.toContain(secret);
    }
  });

  it.each([
    ['401 without a session', 'admin' as const, '', 401],
    ['403 to another role', 'operator' as const, 'session=token', 403],
  ])('answers %s and saves nothing', async (_case, role, cookie, status) => {
    const { app, bookingStore } = setup(role);

    const response = await request(app).post('/admin/bookings').set('Cookie', cookie).send(school);

    expect(response.status).toBe(status);
    expect(bookingStore.create).not.toHaveBeenCalled();
  });

  it.each([
    ['schools', {}, 400],
    ['a confirmation', { participants: { full: 20 }, total: 14000 }, 400],
    ['an empty email', { participants: { full: 2 }, total: 1400, contact: { ...school.contact, email: '' } }, 400],
    ['a day beyond three months', { day: '2027-09-07', participants: { full: 2 }, total: 1400 }, 409],
  ])('leaves the visitor without %s', async (_case, change, status) => {
    const { app, bookingStore } = setup();

    const response = await request(app).post('/bookings').send({ ...school, ...change });

    expect(response.status).toBe(status);
    expect(bookingStore.create).not.toHaveBeenCalled();
  });

  it('counts the emails of an address together with those of the visitors', async () => {
    const { app, post, mailer } = setup();
    const uuid = (n: number) => `3f8b2c1a-5d4e-4f6a-9b7c-8d9e0f1a2b3${n}`;
    for (const n of [0, 1, 2]) {
      await request(app)
        .post('/bookings')
        .send({ ...school, requestId: uuid(n), participants: { full: 2 }, total: 1400 });
    }
    for (const n of [3, 4, 5]) {
      await post({ ...school, requestId: uuid(n) });
    }
    await settle();

    expect(mailer.send).toHaveBeenCalledTimes(5);
  });
});

describe('GET /admin/booking-options', () => {
  it('answers 200 with the starts, the six tariffs and the limits, and forbids caching', async () => {
    const response = await setup().get('/admin/booking-options?day=2027-01-12');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.slots[0]).toStrictEqual({ start: '10:00', guides: [], seatsLeft: 50 });
    expect(response.body.tariffs).toHaveLength(6);
    expect(response.body.groupLimits).toStrictEqual({ min: 1, max: 16 });
  });

  it.each(['', '?day=2027-02-30', '?day=2027-01-12&day=2027-01-13'])('answers 400 to «%s»', async (query) => {
    const response = await setup().get(`/admin/booking-options${query}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
  });

  it.each([
    ['401 without a session', 'admin' as const, '', 401],
    ['403 to another role', 'operator' as const, 'session=token', 403],
  ])('answers %s', async (_case, role, cookie, status) => {
    const response = await request(setup(role).app).get('/admin/booking-options?day=2027-01-12').set('Cookie', cookie);

    expect(response.status).toBe(status);
  });
});

describe('a booking beyond the seats of the slot', () => {
  it.each([
    ['of the administrator, although confirmed', '/admin/bookings', school],
    ['of a visitor', '/bookings', { ...school, participants: { full: 11 }, total: 7700 }],
  ])('answers 409 NOT_ENOUGH_SEATS to one %s, and saves nothing', async (_case, path, body) => {
    const { app, bookingStore } = setup('admin', 10);

    const response = await request(app).post(path).set('Cookie', 'session=token').send(body);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'NOT_ENOUGH_SEATS' });
    expect(bookingStore.create).not.toHaveBeenCalled();
  });

  it.each(['/bookings', '/admin/bookings'] as const)('is documented among the answers of POST %s', (path) => {
    expect(JSON.stringify(openApiDocument.paths[path].post.responses['409'])).toContain('NOT_ENOUGH_SEATS');
  });
});
