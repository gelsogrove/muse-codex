import { Forbidden, hashToken, Unauthenticated } from '../domain/access';
import type { AccessStore, SessionOwner } from '../ports/accessStore';
import { authenticateAdmin } from './authenticateAdmin';

const now = new Date('2026-12-23T10:00:00Z');
const later = new Date('2026-12-23T11:00:00Z');

function fakeStore(session?: SessionOwner): jest.Mocked<AccessStore> {
  return {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn().mockResolvedValue(session),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
}

describe('authenticateAdmin', () => {
  it('returns the administrator who owns the session, looked up by the hash of the token', async () => {
    const store = fakeStore({ username: 'anna', role: 'admin', expiresAt: later });

    await expect(authenticateAdmin(store, 'token', now)).resolves.toMatchObject({ username: 'anna' });
    expect(store.findSession).toHaveBeenCalledWith(hashToken('token'));
  });

  it('refuses a request without a session', async () => {
    const store = fakeStore();

    await expect(authenticateAdmin(store, undefined, now)).rejects.toThrow(Unauthenticated);
    expect(store.findSession).not.toHaveBeenCalled();
  });

  it('refuses an unknown session', async () => {
    await expect(authenticateAdmin(fakeStore(undefined), 'invented', now)).rejects.toThrow(Unauthenticated);
  });

  it('refuses a session from the moment it expires', async () => {
    const store = fakeStore({ username: 'anna', role: 'admin', expiresAt: now });

    await expect(authenticateAdmin(store, 'token', now)).rejects.toThrow(Unauthenticated);
  });

  it('refuses a user who is not an administrator', async () => {
    const store = fakeStore({ username: 'oscar', role: 'operator', expiresAt: later });

    await expect(authenticateAdmin(store, 'token', now)).rejects.toThrow(Forbidden);
  });
});
