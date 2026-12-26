import request from 'supertest';
import { hashToken, type User } from '../../../domain/access';
import { hashPassword } from '../../../domain/password';
import type { AccessStore, Session } from '../../../ports/accessStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { GuideStore } from '../../../ports/guideStore';
import { createApp } from './app';

// Never used by these tests.
const bookingDependencies = { bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() }, bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() }, inTransaction: jest.fn() };

let anna: User;
let log: jest.SpyInstance;

beforeAll(async () => {
  anna = { id: 7, username: 'anna', role: 'admin', passwordHash: await hashPassword('correct-password') };
});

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

/** A fake store that keeps the sessions of one user in memory. */
function setup({ attempts = 1 } = {}) {
  const sessions = new Map<string, Session>();
  const store: jest.Mocked<AccessStore> = {
    countLoginAttempt: jest.fn().mockResolvedValue(attempts),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(async (username: string) => (username === anna.username ? anna : undefined)),
    createSession: jest.fn(async (...[session]: [Session, string]) => Boolean(sessions.set(session.tokenHash, session))),
    findSession: jest.fn(async (tokenHash: string) => {
      const session = sessions.get(tokenHash);
      return session && { username: anna.username, role: anna.role, expiresAt: session.expiresAt };
    }),
    deleteSession: jest.fn(async (tokenHash: string) => void sessions.delete(tokenHash)),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
  const pricesAndLimitsStore = { get: jest.fn(), save: jest.fn() };
  const app = createApp({ database: { ping: async () => {} }, accessStore: store, calendarStore, guideStore, pricesAndLimitsStore, ...bookingDependencies });
  return { app, store, sessions };
}

const credentials = { username: 'anna', password: 'correct-password' };

/** Everything written to the log, as one text. */
const logged = () => log.mock.calls.flat().join(' ');

describe('POST /session', () => {
  it('answers 204 and sets an HttpOnly, Secure, SameSite=Strict cookie that lasts 8 hours', async () => {
    const { app } = setup();

    const response = await request(app).post('/session').send(credentials);

    expect(response.status).toBe(204);
    const cookie = response.headers['set-cookie'][0];
    expect(cookie).toMatch(/^session=[\w-]{43};/);
    expect(cookie).toContain('Max-Age=28800');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Strict');
  });

  it('keeps on the server only the hash of the cookie value', async () => {
    const { app, sessions } = setup();

    const response = await request(app).post('/session').send(credentials);

    const token = response.headers['set-cookie'][0].split(';')[0].replace('session=', '');
    expect([...sessions.keys()]).toEqual([hashToken(token)]);
  });

  it('answers the same 401, without a cookie, for a wrong password and an unknown user', async () => {
    const { app } = setup();

    const wrongPassword = await request(app).post('/session').send({ username: 'anna', password: 'wrong-password' });
    const unknownUser = await request(app).post('/session').send({ username: 'nobody', password: 'wrong-password' });

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body).toEqual({ code: 'INVALID_CREDENTIALS' });
    expect(unknownUser.status).toBe(wrongPassword.status);
    expect(unknownUser.text).toBe(wrongPassword.text);
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
    expect(unknownUser.headers['set-cookie']).toBeUndefined();
  });

  it('answers 429 without opening a session when the username is blocked', async () => {
    const { app, store } = setup({ attempts: 6 });

    const response = await request(app).post('/session').send(credentials);

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ code: 'TOO_MANY_ATTEMPTS' });
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(store.createSession).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing password', { username: 'anna' }],
    ['a missing username', { password: 'secret' }],
    ['a username that is not a text', { username: 42, password: 'secret' }],
    ['a password that is not a text', { username: 'anna', password: ['secret'] }],
    ['an empty username', { username: '', password: 'secret' }],
    ['an empty password', { username: 'anna', password: '' }],
    ['a username too long', { username: 'a'.repeat(101), password: 'secret' }],
    ['a password too long', { username: 'anna', password: 'a'.repeat(201) }],
    ['a list instead of an object', []],
  ])('answers 400 for %s', async (_case, body) => {
    const { app, store } = setup();

    const response = await request(app).post('/session').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.countLoginAttempt).not.toHaveBeenCalled();
  });

  it('answers 400 to a body that is not JSON', async () => {
    const { app, store } = setup();

    const response = await request(app).post('/session').type('form').send(credentials);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.countLoginAttempt).not.toHaveBeenCalled();
  });

  it('refuses a body that is too large', async () => {
    const { app } = setup();

    const response = await request(app)
      .post('/session')
      .send({ ...credentials, extra: 'a'.repeat(5000) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
  });

  it('answers 500 without details and opens no session when the store fails', async () => {
    const { app, store } = setup();
    store.countLoginAttempt.mockRejectedValue(new Error('relation "login_attempts" does not exist'));

    const response = await request(app).post('/session').send(credentials);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
    expect(store.createSession).not.toHaveBeenCalled();
  });
});

describe('log of refused logins', () => {
  it.each([
    ['wrong credentials', 1, 'INVALID_CREDENTIALS'],
    ['too many attempts', 6, 'TOO_MANY_ATTEMPTS'],
  ])('records %s without the password or the typed username', async (_case, attempts, reason) => {
    const { app } = setup({ attempts });

    await request(app).post('/session').send({ username: 'typed-username', password: 'typed-password' });

    expect(logged()).toContain(reason);
    expect(logged()).not.toContain('typed-password');
    expect(logged()).not.toContain('typed-username');
  });

  it('never writes the password of a malformed JSON body', async () => {
    const { app } = setup();

    const response = await request(app)
      .post('/session')
      .type('json')
      .send('{"username":"anna","password":FakeSecret"}');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(logged()).toContain('INVALID_REQUEST');
    expect(logged()).not.toContain('FakeSecret');
  });
});

describe('log of internal errors', () => {
  it('records the code of an error without a message', async () => {
    const { app, store } = setup();
    store.countLoginAttempt.mockRejectedValue(Object.assign(new Error(''), { code: 'ECONNREFUSED' }));

    await request(app).post('/session').send(credentials).expect(500);

    expect(logged()).toContain('ECONNREFUSED');
  });
});

describe('DELETE /session', () => {
  it('deletes the session, so that the same cookie is then refused', async () => {
    const { app } = setup();
    const loggedIn = await request(app).post('/session').send(credentials);
    const cookie = loggedIn.headers['set-cookie'][0].split(';')[0];
    await request(app).get('/admin/me').set('Cookie', cookie).expect(200);

    const response = await request(app).delete('/session').set('Cookie', cookie);

    expect(response.status).toBe(204);
    expect(response.headers['set-cookie'][0]).toMatch(/^session=;.*Expires=Thu, 01 Jan 1970/);
    await request(app).get('/admin/me').set('Cookie', cookie).expect(401);
  });

  it('removes the cookie from the browser also when the database does not answer', async () => {
    const { app, store } = setup();
    store.deleteSession.mockRejectedValue(new Error('timeout'));

    const response = await request(app).delete('/session').set('Cookie', 'session=token');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
    expect(response.headers['set-cookie']?.[0]).toMatch(/^session=;.*Expires=Thu, 01 Jan 1970/);
  });

  it('answers 204 without a session', async () => {
    const { app, store } = setup();

    const response = await request(app).delete('/session');

    expect(response.status).toBe(204);
    expect(store.deleteSession).not.toHaveBeenCalled();
  });
});
