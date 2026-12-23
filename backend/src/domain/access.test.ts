import { Admin, ATTEMPTS_WINDOW_MS, Forbidden, hashToken, isValidUsername, MAX_ATTEMPTS, SESSION_DURATION_MS } from './access';

describe('access rules', () => {
  it('allows 5 attempts in 15 minutes and sessions of 8 hours', () => {
    expect(MAX_ATTEMPTS).toBe(5);
    expect(ATTEMPTS_WINDOW_MS).toBe(15 * 60 * 1000);
    expect(SESSION_DURATION_MS).toBe(8 * 60 * 60 * 1000);
  });

  it('recognises an administrator', () => {
    expect(Admin.from({ username: 'anna', role: 'admin' }).username).toBe('anna');
  });

  it('cannot be replaced by a plain object', () => {
    const forAdministrators = (admin: Admin) => admin.username;

    // @ts-expect-error only Admin.from can prove that the role was checked
    forAdministrators({ username: 'x' });
  });

  it('refuses a user with another role', () => {
    expect(() => Admin.from({ username: 'oscar', role: 'operator' })).toThrow(Forbidden);
  });

  it('keeps only the SHA-256 of a session token', () => {
    expect(hashToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it.each([undefined, 42, '', 'a'.repeat(101), 'an\u0000na'])('refuses %p as a username', (value) => {
    expect(isValidUsername(value)).toBe(false);
  });

  it('accepts a username of 100 characters', () => {
    expect(isValidUsername('a'.repeat(100))).toBe(true);
  });
});
