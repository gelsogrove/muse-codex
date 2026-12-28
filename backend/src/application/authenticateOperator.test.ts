import { Forbidden, hashToken, Unauthenticated } from '../domain/access';
import type { AccessStore, SessionOwner } from '../ports/accessStore';
import { authenticateOperator } from './authenticateOperator';

const now = new Date('2026-12-28T10:00:00Z');
const later = new Date('2026-12-28T11:00:00Z');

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

describe('authenticateOperator', () => {
  it('returns the operator who owns the session, looked up by the hash of the token', async () => {
    const store = fakeStore({ username: 'oscar', role: 'operator', expiresAt: later });

    await expect(authenticateOperator(store, 'token', now)).resolves.toMatchObject({ username: 'oscar' });
    expect(store.findSession).toHaveBeenCalledWith(hashToken('token'));
  });

  it('refuses a request without a session', async () => {
    const store = fakeStore();

    await expect(authenticateOperator(store, undefined, now)).rejects.toThrow(Unauthenticated);
    expect(store.findSession).not.toHaveBeenCalled();
  });

  it('refuses an unknown session', async () => {
    await expect(authenticateOperator(fakeStore(), 'invented', now)).rejects.toThrow(Unauthenticated);
  });

  it('refuses a session from the moment it expires', async () => {
    const store = fakeStore({ username: 'oscar', role: 'operator', expiresAt: now });

    await expect(authenticateOperator(store, 'token', now)).rejects.toThrow(Unauthenticated);
  });

  it('refuses an administrator', async () => {
    const store = fakeStore({ username: 'anna', role: 'admin', expiresAt: later });

    await expect(authenticateOperator(store, 'token', now)).rejects.toThrow(Forbidden);
  });
});
