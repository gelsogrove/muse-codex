import type { Role, User } from '../domain/access';

export interface Session {
  tokenHash: string;
  userId: number;
  expiresAt: Date;
}

export interface SessionOwner {
  username: string;
  role: Role;
  expiresAt: Date;
}

export interface AccessStore {
  /**
   * Counts one attempt and returns how many there are in the current window,
   * which starts at the first one and is not extended by the following ones.
   */
  countLoginAttempt(username: string, now: Date, windowMs: number): Promise<number>;
  /** Clears the attempts of this username, and drops those of every finished window. */
  clearLoginAttempts(username: string, now: Date, windowMs: number): Promise<void>;
  findUserByUsername(username: string): Promise<User | undefined>;
  /** Saves the session only if the password hash is still the given one, and tells whether it did. */
  createSession(session: Session, passwordHash: string): Promise<boolean>;
  findSession(tokenHash: string): Promise<SessionOwner | undefined>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteExpiredSessions(now: Date): Promise<void>;
  /** Creates the administrator or replaces the password, dropping their sessions and attempts. */
  saveAdmin(username: string, passwordHash: string): Promise<void>;
}

export interface OperatorStore {
  /** Creates the operator or replaces the password, dropping their sessions and attempts. */
  saveOperator(username: string, passwordHash: string): Promise<void>;
}
