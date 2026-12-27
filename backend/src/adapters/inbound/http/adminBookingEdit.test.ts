import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import { INITIAL_CALENDAR } from '../../../domain/calendar';
import { INITIAL_PRICES_AND_LIMITS } from '../../../domain/pricesAndLimits';
import { INITIAL_PRICES, priceBooking } from '../../../domain/pricing';
import type { AccessStore } from '../../../ports/accessStore';
import type { BookingEdits, EditableBooking } from '../../../ports/bookingChanges';
import type { BookingReader } from '../../../ports/bookingReader';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import { type AppDependencies, createApp } from './app';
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

const saved: EditableBooking = {
  day: '2027-01-13',
  start: '10:00',
  cancelled: false,
  guideId: null,
  language: null,
  lines: priceBooking({ full: 3 }, INITIAL_PRICES),
};

/** One more person, above the maximum of 3 set below. */
const body = {
  day: '2027-01-13',
  start: '10:00',
  participants: { full: 4 },
  contact: { name: 'Anna Prova', email: '', phone: '+39 000 0000000' },
  total: 2800,
  confirmed: true,
};

/** A logged in user, and fake stores with one booking, number 41. */
function setup(role: Role = 'admin', booking = saved) {
  const edits: jest.Mocked<BookingEdits> = {
    findById: jest.fn(async (id) => (id === 41 ? booking : undefined)),
    update: jest.fn(),
  };
  const calendarStore = { getSettings: jest.fn().mockResolvedValue(INITIAL_CALENDAR), findDays: jest.fn().mockResolvedValue([]) };
  const guideStore = { findAll: jest.fn().mockResolvedValue([]) };
  const bookingStore = { findConfirmed: jest.fn().mockResolvedValue([]) };
  const pricesAndLimitsStore = {
    get: jest.fn().mockResolvedValue({ ...INITIAL_PRICES_AND_LIMITS, groupLimits: { min: 1, max: 3 } }),
  };
  const bookingReader = { findById: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<BookingReader>;
  const inTransaction: InTransaction<ChangeStores> = (work) =>
    work({
      edits,
      calendar: calendarStore,
      guides: guideStore,
      bookings: bookingStore,
      pricesAndLimits: pricesAndLimitsStore,
    } as unknown as ChangeStores);
  const accessStore = {
    findSession: jest.fn(async (tokenHash: string) =>
      tokenHash === hashToken('token') ? { username: 'anna', role, expiresAt: new Date(Date.now() + 60_000) } : undefined,
    ),
  } as unknown as AccessStore;
  const mailer = { send: jest.fn(async () => {}) };
  const app = createApp({
    accessStore,
    calendarStore,
    guideStore,
    bookingStore,
    pricesAndLimitsStore,
    bookingReader,
    inTransaction,
    mailer,
  } as unknown as AppDependencies);
  const put = (id: string, change: object = body) =>
    request(app).put(`/admin/bookings/${id}`).set('Cookie', 'session=token').send(change);
  const get = (path: string) => request(app).get(path).set('Cookie', 'session=token');
  return { app, put, get, edits, mailer, bookingReader };
}

describe('PUT /admin/bookings/:id', () => {
  it('answers 204, saves, sends nothing and logs who changed which booking only', async () => {
    const { put, edits, mailer } = setup();

    const response = await put('41');

    expect(response.status).toBe(204);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(edits.update).toHaveBeenCalledWith(41, expect.objectContaining({ contact: body.contact, total: 2800 }));
    expect(mailer.send).not.toHaveBeenCalled();
    expect(written()).toBe(JSON.stringify([['Booking changed: 41 by anna, total 2100 -> 2800']]));
  });

  it.each([
    ['nothing', {}],
    ['a text', { confirmed: 'true' }],
  ])('answers 400 to a group outside the limits confirmed with %s', async (_case, confirmation) => {
    const { put, edits } = setup();

    const response = await put('41', { ...body, confirmed: undefined, ...confirmation });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'GROUP_SIZE_OUT_OF_LIMITS' });
    expect(edits.update).not.toHaveBeenCalled();
  });

  it.each([
    ['the number 0', '0', {}],
    ['nobody', '41', { participants: { full: 0 } }],
    ['a negative count', '41', { participants: { full: -1, reduced: 3 } }],
    ['a decimal count', '41', { participants: { full: 2.5 } }],
    ['a count that is not a number', '41', { participants: { full: 'four' } }],
    ['an unknown tariff', '41', { participants: { vip: 2 } }],
    ['a day that does not exist', '41', { day: '2027-02-30' }],
    ['a guide without a language', '41', { guideId: 7 }],
    ['a name of spaces', '41', { contact: { ...body.contact, name: '  ' } }],
    ['no total', '41', { total: undefined }],
  ])('answers 400 to %s, and changes nothing', async (_case, id, part) => {
    const { put, edits } = setup();

    const response = await put(id, { ...body, ...part });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(edits.update).not.toHaveBeenCalled();
  });

  it.each([
    ['404 BOOKING_NOT_FOUND', '999', saved, {}, 404, 'BOOKING_NOT_FOUND'],
    ['409 BOOKING_CANCELLED', '41', { ...saved, cancelled: true }, {}, 409, 'BOOKING_CANCELLED'],
    ['409 TOTAL_CHANGED', '41', saved, { total: 1 }, 409, 'TOTAL_CHANGED'],
    ['409 SLOT_NOT_AVAILABLE', '41', saved, { day: '2027-01-11' }, 409, 'SLOT_NOT_AVAILABLE'],
  ])('answers %s and logs no change', async (_case, id, booking, part, status, code) => {
    const { put, edits } = setup('admin', booking);

    const response = await put(id, { ...body, ...part });

    expect(response.status).toBe(status);
    expect(response.body).toEqual({ code });
    expect(edits.update).not.toHaveBeenCalled();
    expect(written()).not.toContain('Booking changed');
  });

  it.each([
    ['401 without a session', 'admin' as const, '', 401],
    ['403 to another role', 'operator' as const, 'session=token', 403],
  ])('answers %s and changes nothing', async (_case, role, cookie, status) => {
    const { app, edits } = setup(role);

    const response = await request(app).put('/admin/bookings/41').set('Cookie', cookie).send(body);

    expect(response.status).toBe(status);
    expect(edits.update).not.toHaveBeenCalled();
  });

  it('writes nothing of who booked in the logs, also when the database fails', async () => {
    const { put, edits } = setup();
    edits.update.mockRejectedValueOnce(
      Object.assign(new Error('connection lost'), { detail: 'Failing row contains (Anna Prova, 000 0000000)' }),
    );

    const response = await put('41');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
    expect(written()).not.toContain('Booking changed');
    expect(written()).not.toContain('Anna Prova');
    expect(written()).not.toContain('000 0000000');
  });

  it('is documented with every answer', () => {
    const { responses } = openApiDocument.paths['/admin/bookings/{id}'].put;

    expect(Object.keys(responses).sort()).toEqual(['204', '400', '401', '403', '404', '409', '413', '415', '500']);
  });
});

describe('GET /admin/booking-options with a booking', () => {
  it('answers 404 for a number that no booking has', async () => {
    const { get, bookingReader } = setup();

    const response = await get('/admin/booking-options?day=2027-01-13&booking=999');

    expect(response.status).toBe(404);
    expect(bookingReader.findById).toHaveBeenCalledWith(999);
  });

  it.each(['abc', '0', '', '1&booking=2'])('answers 400 to the number %s', async (booking) => {
    const { get, bookingReader } = setup();

    const response = await get(`/admin/booking-options?day=2027-01-13&booking=${booking}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(bookingReader.findById).not.toHaveBeenCalled();
  });
});
