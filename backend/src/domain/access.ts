import { createHash } from 'node:crypto';

export type Role = 'admin' | 'operator';

export interface User {
  id: number;
  username: string;
  passwordHash: string;
  role: Role;
}

export const MAX_ATTEMPTS = 5;
export const ATTEMPTS_WINDOW_MS = 15 * 60 * 1000;
export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

const USERNAME_MAX_LENGTH = 100;

export class InvalidCredentials extends Error {}
export class TooManyAttempts extends Error {}
export class Unauthenticated extends Error {}
export class Forbidden extends Error {}

/**
 * Proof that the role was checked: every administrative use case takes one as
 * its first parameter, and `from` is the only way to get it.
 */
export class Admin {
  // A private member makes the type nominal: a plain object is not an Admin.
  declare private readonly checked: true;

  private constructor(readonly username: string) {}

  static from({ username, role }: { username: string; role: Role }): Admin {
    if (role !== 'admin') {
      throw new Forbidden();
    }
    return new Admin(username);
  }
}

/**
 * The same proof for the operator at the entrance: every use case of the entrance
 * takes one as its first parameter.
 */
export class Operator {
  declare private readonly checked: true;

  private constructor(readonly username: string) {}

  static from({ username, role }: { username: string; role: Role }): Operator {
    if (role !== 'operator') {
      throw new Forbidden();
    }
    return new Operator(username);
  }
}

/** PostgreSQL cannot store the NUL character. */
export function isValidUsername(value: unknown): value is string {
  return (
    typeof value === 'string' && value.length > 0 && value.length <= USERNAME_MAX_LENGTH && !value.includes('\u0000')
  );
}

/** Only this hash is stored: reading the database is not enough to use a session. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
