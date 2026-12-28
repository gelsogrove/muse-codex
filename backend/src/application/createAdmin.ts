import { generatePassword, hashPassword } from '../domain/password';
import type { AccessStore } from '../ports/accessStore';

/** Returns the new password, which cannot be read again. */
export async function createAdmin(store: AccessStore, username: string): Promise<string> {
  const password = generatePassword();
  await store.saveAdmin(username, await hashPassword(password));
  return password;
}
