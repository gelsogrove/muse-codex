import { scryptSync } from 'node:crypto';
import { hashPassword, UNKNOWN_USER_HASH, verifyPassword } from './password';

describe('password hashing', () => {
  it('accepts the password that produced the hash', async () => {
    const hash = await hashPassword('correct-password');

    await expect(verifyPassword('correct-password', hash)).resolves.toBe(true);
  });

  it('rejects any other password', async () => {
    const hash = await hashPassword('correct-password');

    await expect(verifyPassword('wrong-password', hash)).resolves.toBe(false);
  });

  it('salts every hash and never keeps the password', async () => {
    const first = await hashPassword('correct-password');
    const second = await hashPassword('correct-password');

    expect(first).not.toBe(second);
    expect(first).not.toContain('correct-password');
  });

  it('stores an scrypt hash with N=2^15, r=8 and p=3', async () => {
    const [salt, key] = (await hashPassword('correct-password')).split(':');

    const expected = scryptSync('correct-password', Buffer.from(salt, 'hex'), 64, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    });

    expect(key).toBe(expected.toString('hex'));
  });

  it('has a hash for unknown users that costs as much as a real one and matches nothing', async () => {
    const real = await hashPassword('correct-password');

    expect(UNKNOWN_USER_HASH.split(':').map((part) => part.length)).toEqual(
      real.split(':').map((part) => part.length),
    );
    await expect(verifyPassword('', UNKNOWN_USER_HASH)).resolves.toBe(false);
  });
});
