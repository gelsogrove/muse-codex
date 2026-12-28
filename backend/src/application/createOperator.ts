import { generatePassword, hashPassword } from '../domain/password';
import type { OperatorStore } from '../ports/accessStore';

/** Returns the new password, which cannot be read again. */
export async function createOperator(store: OperatorStore, username: string): Promise<string> {
  const password = generatePassword();
  await store.saveOperator(username, await hashPassword(password));
  return password;
}
