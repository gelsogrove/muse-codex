import request from 'supertest';
import { hashToken, type Role, Unauthenticated } from '../../../domain/access';
import type { AccessStore } from '../../../ports/accessStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { GuideStore } from '../../../ports/guideStore';
import { adminOf } from './adminRouter';
import { createApp } from './app';
import { openApiDocument } from './openapi';

// Never used by these tests.
const bookingDependencies = { bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() }, bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() }, inTransaction: jest.fn() };

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

// No test of this file reaches the calendar.
const calendarStore: CalendarStore = {
  getSettings: jest.fn(),
  saveSettings: jest.fn(),
  findDays: jest.fn(),
  saveDay: jest.fn(),
  deleteDay: jest.fn(),
};
const guideStore: GuideStore = {
  findAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  setActive: jest.fn(),
};

/** A store with at most one session, for the cookie value "token". */
function setup(role?: Role, expiresAt = new Date(Date.now() + 60_000)) {
  const store: jest.Mocked<AccessStore> = {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(async (tokenHash: string) =>
      role && tokenHash === hashToken('token') ? { username: 'anna', role, expiresAt } : undefined,
    ),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
  const pricesAndLimitsStore = { get: jest.fn(), save: jest.fn() };
  return createApp({ database: { ping: async () => {} }, accessStore: store, calendarStore, guideStore, pricesAndLimitsStore, ...bookingDependencies });
}

describe('administrative area', () => {
  it('answers 200 with the username of the administrator', async () => {
    const response = await request(setup('admin')).get('/admin/me').set('Cookie', 'other=1; session=token');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ username: 'anna' });
  });

  it('answers 401 without a session cookie', async () => {
    const response = await request(setup('admin')).get('/admin/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
  });

  it('answers 401 for an invented session', async () => {
    const response = await request(setup('admin')).get('/admin/me').set('Cookie', 'session=invented');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
  });

  it('answers 401 for an expired session', async () => {
    const app = setup('admin', new Date(Date.now() - 1000));

    const response = await request(app).get('/admin/me').set('Cookie', 'session=token');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
  });

  it('answers 403 to a user who is not an administrator', async () => {
    const response = await request(setup('operator')).get('/admin/me').set('Cookie', 'session=token');

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'FORBIDDEN' });
  });

  it('answers 401 also for a path that does not exist', async () => {
    const response = await request(setup()).post('/admin/anything/else');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
  });

  it('answers 404 for a path that does not exist only to an administrator', async () => {
    const response = await request(setup('admin')).get('/admin/anything').set('Cookie', 'session=token');

    expect(response.status).toBe(404);
  });

  it.each([
    ['the administrator', 'admin' as const, 'session=token', 200],
    ['a request without a session', 'admin' as const, '', 401],
    ['another role', 'operator' as const, 'session=token', 403],
    ['a path that does not exist', 'admin' as const, 'session=token', 404],
  ])('forbids caching the answer to %s', async (_case, role, cookie, status) => {
    const path = status === 404 ? '/admin/anything' : '/admin/me';

    const response = await request(setup(role)).get(path).set('Cookie', cookie);

    expect(response.status).toBe(status);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('gives no administrator to a route that did not pass the check', () => {
    const response = { locals: {} } as Parameters<typeof adminOf>[0];

    expect(() => adminOf(response)).toThrow(Unauthenticated);
  });
});

const PUBLIC_ENDPOINTS = [
  'get /health',
  'post /session',
  'delete /session',
  'get /slots',
  'get /tariffs',
  'post /bookings',
];

const protectedEndpoints = Object.entries(openApiDocument.paths)
  .flatMap(([path, operations]) => Object.keys(operations).map((method) => [method, path] as const))
  .filter(([method, path]) => !PUBLIC_ENDPOINTS.includes(`${method} ${path}`));

describe('every documented endpoint that is not public', () => {
  it.each(protectedEndpoints)('%s %s answers 401 without a session', async (method, path) => {
    const url = path.replace(/\{[^}]+\}/g, '1');

    const response = await request(setup())[method as 'get' | 'post' | 'put' | 'patch' | 'delete'](url);

    expect(response.status).toBe(401);
  });
});
