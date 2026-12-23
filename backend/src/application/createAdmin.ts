import { randomBytes } from 'node:crypto';
import { hashPassword } from '../domain/password';
import type { AccessStore } from '../ports/accessStore';

// 128 bits: random enough that no strength rule is needed.
const PASSWORD_BYTES = 16;

/** Returns the new password, which cannot be read again. */
export async function createAdmin(store: AccessStore, username: string): Promise<string> {
  const password = randomBytes(PASSWORD_BYTES).toString('base64url');
  await store.saveAdmin(username, await hashPassword(password));
  return password;
}
