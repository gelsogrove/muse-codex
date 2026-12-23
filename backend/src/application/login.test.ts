import crypto from 'node:crypto';
import { hashToken, InvalidCredentials, TooManyAttempts, type User } from '../domain/access';
import { hashPassword } from '../domain/password';
import type { AccessStore } from '../ports/accessStore';
import { login } from './login';

const now = new Date('2026-12-23T10:00:00Z');
let anna: User;

beforeAll(async () => {
  anna = { id: 7, username: 'anna', role: 'admin', passwordHash: await hashPassword('correct-password') };
});

function fakeStore(user?: User, attempts = 1): jest.Mocked<AccessStore> {
  return {
    countLoginAttempt: jest.fn().mockResolvedValue(attempts),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn().mockResolvedValue(user),
    createSession: jest.fn().mockResolvedValue(true),
    findSession: jest.fn(),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
}

describe('login', () => {
  it('opens a session that lasts 8 hours and stores only the hash of its token', async () => {
    const store = fakeStore(anna);

    const token = await login(store, 'anna', 'correct-password', now);

    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
    expect(store.createSession).toHaveBeenCalledWith({
      tokenHash: hashToken(token),
      userId: 7,
      expiresAt: new Date('2026-12-23T18:00:00Z'),
    }, anna.passwordHash);
  });

  it('creates a new token at every login', async () => {
    const store = fakeStore(anna);

    const first = await login(store, 'anna', 'correct-password', now);
    const second = await login(store, 'anna', 'correct-password', now);

    expect(first).not.toBe(second);
  });

  it('deletes the expired sessions after a successful login', async () => {
    const store = fakeStore(anna);

    await login(store, 'anna', 'correct-password', now);

    expect(store.deleteExpiredSessions).toHaveBeenCalledWith(now);
  });

  it('refuses the login when the password changed while it was being checked', async () => {
    const store = fakeStore(anna);
    store.createSession.mockResolvedValue(false);

    await expect(login(store, 'anna', 'correct-password', now)).rejects.toThrow(InvalidCredentials);
    expect(store.clearLoginAttempts).not.toHaveBeenCalled();
  });

  it('runs scrypt for an unknown user too, so that the answer takes the same time', async () => {
    const scrypt = jest.spyOn(crypto, 'scrypt');

    await expect(login(fakeStore(undefined), 'nobody', 'typed-password', now)).rejects.toThrow(InvalidCredentials);

    expect(scrypt).toHaveBeenCalledTimes(1);
    expect(scrypt.mock.calls[0][0]).toBe('typed-password');
    scrypt.mockRestore();
  });

  it('refuses a wrong password without opening a session', async () => {
    const store = fakeStore(anna);

    await expect(login(store, 'anna', 'wrong-password', now)).rejects.toThrow(InvalidCredentials);
    expect(store.createSession).not.toHaveBeenCalled();
  });

  it('refuses an unknown user with the same error', async () => {
    const store = fakeStore(undefined);

    await expect(login(store, 'nobody', 'correct-password', now)).rejects.toThrow(InvalidCredentials);
    expect(store.createSession).not.toHaveBeenCalled();
  });
});

describe('limit on failed attempts', () => {
  it('blocks the sixth attempt even with the right password, without checking it', async () => {
    const store = fakeStore(anna, 6);

    await expect(login(store, 'anna', 'correct-password', now)).rejects.toThrow(TooManyAttempts);
    expect(store.findUserByUsername).not.toHaveBeenCalled();
    expect(store.createSession).not.toHaveBeenCalled();
  });

  it('still checks the fifth attempt', async () => {
    const store = fakeStore(anna, 5);

    await expect(login(store, 'anna', 'correct-password', now)).resolves.toEqual(expect.any(String));
  });

  it('blocks a username that does not exist in the same way', async () => {
    const store = fakeStore(undefined, 6);

    await expect(login(store, 'nobody', 'correct-password', now)).rejects.toThrow(TooManyAttempts);
  });

  it('counts the attempt in a 15 minute window before reading the user', async () => {
    const store = fakeStore(anna);

    await login(store, 'anna', 'correct-password', now);

    expect(store.countLoginAttempt).toHaveBeenCalledWith('anna', now, 15 * 60 * 1000);
    expect(store.countLoginAttempt.mock.invocationCallOrder[0]).toBeLessThan(
      store.findUserByUsername.mock.invocationCallOrder[0],
    );
  });

  it('resets the count after a successful login', async () => {
    const store = fakeStore(anna);

    await login(store, 'anna', 'correct-password', now);

    expect(store.clearLoginAttempts).toHaveBeenCalledWith('anna', now, 15 * 60 * 1000);
  });

  it('keeps the count after a failed login', async () => {
    const store = fakeStore(anna);

    await expect(login(store, 'anna', 'wrong-password', now)).rejects.toThrow(InvalidCredentials);
    expect(store.clearLoginAttempts).not.toHaveBeenCalled();
  });
});
