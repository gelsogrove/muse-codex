import { randomBytes } from 'node:crypto';
import {
  ATTEMPTS_WINDOW_MS,
  hashToken,
  InvalidCredentials,
  MAX_ATTEMPTS,
  SESSION_DURATION_MS,
  TooManyAttempts,
} from '../domain/access';
import { UNKNOWN_USER_HASH, verifyPassword } from '../domain/password';
import type { AccessStore } from '../ports/accessStore';

const TOKEN_BYTES = 32;

/** Returns the token of the new session. */
export async function login(store: AccessStore, username: string, password: string, now = new Date()): Promise<string> {
  // Counted before the password is checked: concurrent requests cannot get around the limit.
  if ((await store.countLoginAttempt(username, now, ATTEMPTS_WINDOW_MS)) > MAX_ATTEMPTS) {
    throw new TooManyAttempts();
  }

  const user = await store.findUserByUsername(username);
  const matches = await verifyPassword(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
  if (!user || !matches) {
    throw new InvalidCredentials();
  }

  const token = randomBytes(TOKEN_BYTES).toString('base64url');
  const saved = await store.createSession(
    { tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(now.getTime() + SESSION_DURATION_MS) },
    user.passwordHash,
  );
  // The password was replaced while the old one was being checked.
  if (!saved) {
    throw new InvalidCredentials();
  }

  await store.clearLoginAttempts(username, now, ATTEMPTS_WINDOW_MS);
  await store.deleteExpiredSessions(now);
  return token;
}
