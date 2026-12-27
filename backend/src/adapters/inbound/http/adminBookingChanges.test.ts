import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import type { AccessStore } from '../../../ports/accessStore';
import type { BookingChanges, StoredBooking } from '../../../ports/bookingChanges';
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

const toCome: StoredBooking = { day: '2027-01-13', start: '10:00', cancelled: false };

/** A logged in user, and a transaction with the changes of one booking, number 41. */
function setup(role: Role = 'admin', booking = toCome, commit: () => void = () => {}) {
  const changes: jest.Mocked<BookingChanges> = {
    findById: jest.fn(async (id) => (id === 41 ? booking : undefined)),
    cancel: jest.fn().mockResolvedValue(undefined),
  };
  const inTransaction: InTransaction<ChangeStores> = async (work) => {
    const result = await work({ changes } as unknown as ChangeStores);
    commit();
    return result;
  };
  const accessStore = {
    findSession: jest.fn(async (tokenHash: string) =>
      tokenHash === hashToken('token') ? { username: 'anna', role, expiresAt: new Date(Date.now() + 60_000) } : undefined,
    ),
  } as unknown as AccessStore;
  const mailer = { send: jest.fn(async () => {}) };
  const app = createApp({ accessStore, inTransaction, mailer } as unknown as AppDependencies);
  const put = (id: string, body: object = { status: 'cancelled' }) =>
    request(app).put(`/admin/bookings/${id}/status`).set('Cookie', 'session=token').send(body);
  return { app, put, changes, mailer };
}

describe('PUT /admin/bookings/:id/status', () => {
  // More than the port gives, so that nothing of who booked could be logged unnoticed.
  const withVisitor = {
    ...toCome,
    name: 'Anna Prova',
    phone: '+39 000 0000000',
    email: 'anna@example.com',
    code: '7K3M-9QXT-2BFW',
  };

  it('answers 204, cancels, forbids caching, sends nothing and logs who cancelled which booking only', async () => {
    const { put, changes, mailer } = setup('admin', withVisitor);

    const response = await put('41');

    expect(response.status).toBe(204);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(changes.cancel).toHaveBeenCalledWith(41);
    expect(mailer.send).not.toHaveBeenCalled();
    expect(written()).toBe(JSON.stringify([['Booking cancelled: 41 by anna']]));
    for (const secret of ['Anna Prova', '000 0000000', 'anna@example.com', '7K3M-9QXT-2BFW']) {
      expect(written()).not.toContain(secret);
    }
  });

  it('answers 204 to a booking already cancelled, and changes and logs nothing', async () => {
    const { put, changes } = setup('admin', { ...toCome, day: '2027-01-11', cancelled: true });

    const response = await put('41');

    expect(response.status).toBe(204);
    expect(changes.cancel).not.toHaveBeenCalled();
    expect(written()).toBe('[]');
  });

  it('answers 409 VISIT_ALREADY_STARTED to a visit gone by, and changes nothing', async () => {
    const { put, changes } = setup('admin', { ...toCome, day: '2027-01-11' });

    const response = await put('41');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'VISIT_ALREADY_STARTED' });
    expect(changes.cancel).not.toHaveBeenCalled();
    expect(written()).not.toContain('Booking cancelled');
  });

  it('answers 404 for a number that no booking has', async () => {
    const response = await setup().put('999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'BOOKING_NOT_FOUND' });
  });

  it.each([
    ['the number 0', '0', { status: 'cancelled' }],
    ['a number that is a text', 'abc', { status: 'cancelled' }],
    ['a number too large', '2147483648', { status: 'cancelled' }],
    ['no status', '41', {}],
    ['a restore', '41', { status: 'confirmed' }],
    ['a list', '41', ['cancelled']],
  ])('answers 400 to %s, and changes nothing', async (_case, id, body) => {
    const { put, changes } = setup();

    const response = await put(id, body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(changes.cancel).not.toHaveBeenCalled();
  });

  it.each([
    ['401 without a session', 'admin' as const, '', 401],
    ['403 to another role', 'operator' as const, 'session=token', 403],
  ])('answers %s and changes nothing', async (_case, role, cookie, status) => {
    const { app, changes } = setup(role);

    const response = await request(app).put('/admin/bookings/41/status').set('Cookie', cookie).send({ status: 'cancelled' });

    expect(response.status).toBe(status);
    expect(changes.cancel).not.toHaveBeenCalled();
  });

  it('answers 500 when the database fails, and logs nothing of the error but its message', async () => {
    const { put, changes } = setup();
    // As the errors of the database, which quote the row in their detail.
    changes.cancel.mockRejectedValueOnce(
      Object.assign(new Error('connection lost'), { detail: 'Failing row contains (Anna Prova, 000 0000000)' }),
    );

    const response = await put('41');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
    expect(written()).toContain('connection lost');
    expect(written()).not.toContain('Booking cancelled');
    expect(written()).not.toContain('Anna Prova');
    expect(written()).not.toContain('000 0000000');
  });

  it('logs no cancellation when the commit fails, after the change', async () => {
    const { put, changes } = setup('admin', toCome, () => {
      throw new Error('commit failed');
    });

    const response = await put('41');

    expect(changes.cancel).toHaveBeenCalledWith(41);
    expect(response.status).toBe(500);
    expect(written()).not.toContain('Booking cancelled');
  });

  it('is documented with every answer', () => {
    const { responses } = openApiDocument.paths['/admin/bookings/{id}/status'].put;

    expect(Object.keys(responses).sort()).toEqual(['204', '400', '401', '403', '404', '409', '413', '415', '500'].sort());
  });
});
