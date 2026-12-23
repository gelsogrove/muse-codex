import { hashToken } from '../domain/access';
import type { AccessStore } from '../ports/accessStore';
import { logout } from './logout';

function fakeStore(): jest.Mocked<AccessStore> {
  return {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
}

describe('logout', () => {
  it('deletes the session from the server', async () => {
    const store = fakeStore();

    await logout(store, 'token');

    expect(store.deleteSession).toHaveBeenCalledWith(hashToken('token'));
  });

  it('does nothing without a session', async () => {
    const store = fakeStore();

    await logout(store, undefined);

    expect(store.deleteSession).not.toHaveBeenCalled();
  });
});
