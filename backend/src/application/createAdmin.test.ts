import { verifyPassword } from '../domain/password';
import type { AccessStore } from '../ports/accessStore';
import { createAdmin } from './createAdmin';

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

describe('createAdmin', () => {
  it('saves only the hash of the 128 bit password it returns', async () => {
    const store = fakeStore();

    const password = await createAdmin(store, 'anna');

    const [username, hash] = store.saveAdmin.mock.calls[0];
    expect(Buffer.from(password, 'base64url')).toHaveLength(16);
    expect(username).toBe('anna');
    expect(hash).not.toContain(password);
    await expect(verifyPassword(password, hash)).resolves.toBe(true);
  });

  it('generates a different password every time', async () => {
    const store = fakeStore();

    await expect(createAdmin(store, 'anna')).resolves.not.toBe(await createAdmin(store, 'anna'));
  });
});
