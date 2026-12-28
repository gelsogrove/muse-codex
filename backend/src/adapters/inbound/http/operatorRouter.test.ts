import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import type { AccessStore } from '../../../ports/accessStore';
import { createApp } from './app';
import { openApiDocument } from './openapi';

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** A store with at most one session, for the cookie value "token". */
function setup(role?: Role, expiresAt = new Date(Date.now() + 60_000)) {
  const store: jest.Mocked<AccessStore> = {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(async (tokenHash: string) =>
      role && tokenHash === hashToken('token') ? { username: 'oscar', role, expiresAt } : undefined,
    ),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
  // Refusals come before any other store is used: these are never reached.
  return createApp({
    database: { ping: async () => {} },
    accessStore: store,
    calendarStore: { getSettings: jest.fn(), saveSettings: jest.fn(), findDays: jest.fn(), saveDay: jest.fn(), deleteDay: jest.fn() },
    guideStore: { findAll: jest.fn(), create: jest.fn(), update: jest.fn(), setActive: jest.fn() },
    pricesAndLimitsStore: { get: jest.fn(), save: jest.fn() },
    bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() },
    bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() },
    inTransaction: jest.fn(),
  });
}

const anyRequest: [Method, string][] = [
  ['get', '/operator/me'],
  ...(['get', 'post', 'put', 'delete'] as const).map((method): [Method, string] => [method, '/operator/anything/else']),
];

describe('area of the operator', () => {
  it('answers 200 with the username of the operator', async () => {
    const response = await request(setup('operator')).get('/operator/me').set('Cookie', 'session=token');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ username: 'oscar' });
  });

  it.each(anyRequest)('answers 401 to %s %s without a session', async (method, path) => {
    const response = await request(setup('operator'))[method](path);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
  });

  it.each([
    ['an invented session', 'session=invented', new Date(Date.now() + 60_000)],
    ['an expired session', 'session=token', new Date(Date.now() - 1000)],
  ])('answers 401 to %s', async (_case, cookie, expiresAt) => {
    const response = await request(setup('operator', expiresAt)).get('/operator/me').set('Cookie', cookie);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
  });

  it.each(anyRequest)('answers 403 to %s %s of an administrator', async (method, path) => {
    const response = await request(setup('admin'))[method](path).set('Cookie', 'session=token');

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'FORBIDDEN' });
  });

  it('answers 404 for a path that does not exist only to an operator', async () => {
    const response = await request(setup('operator')).get('/operator/anything').set('Cookie', 'session=token');

    expect(response.status).toBe(404);
  });

  it.each([
    ['the operator', 'operator' as const, 'session=token', '/operator/me', 200],
    ['a request without a session', 'operator' as const, '', '/operator/me', 401],
    ['another role', 'admin' as const, 'session=token', '/operator/me', 403],
    ['a path that does not exist', 'operator' as const, 'session=token', '/operator/anything', 404],
  ])('forbids caching the answer to %s', async (_case, role, cookie, path, status) => {
    const response = await request(setup(role)).get(path).set('Cookie', cookie);

    expect(response.status).toBe(status);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('is described in Swagger as protected by the session', () => {
    expect(openApiDocument.paths['/operator/me'].get.security).toEqual([{ session: [] }]);
  });
});

const adminEndpoints = Object.entries(openApiDocument.paths)
  .filter(([path]) => path.startsWith('/admin/'))
  .flatMap(([path, operations]) => Object.keys(operations).map((method) => [method as Method, path] as const));

describe('every documented administrative endpoint', () => {
  it('is listed', () => {
    expect(adminEndpoints.length).toBeGreaterThan(1);
  });

  it.each(adminEndpoints)('%s %s answers 403 to an operator', async (method, path) => {
    const url = path.replace(/\{[^}]+\}/g, '1');

    const response = await request(setup('operator'))[method](url).set('Cookie', 'session=token');

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'FORBIDDEN' });
  });
});
