import type { Pool } from 'pg';
import type { Role, User } from '../../../domain/access';
import type { AccessStore, OperatorStore, SessionOwner } from '../../../ports/accessStore';

// One statement: concurrent requests cannot read the same count. When the window
// is over the count starts again, otherwise first_at stays where it was.
const COUNT_ATTEMPT = `
  INSERT INTO login_attempts AS a (username, attempts, first_at) VALUES ($1, 1, $2)
  ON CONFLICT (username) DO UPDATE SET
    attempts = CASE WHEN a.first_at <= $3 THEN 1 ELSE a.attempts + 1 END,
    first_at = CASE WHEN a.first_at <= $3 THEN $2 ELSE a.first_at END
  RETURNING attempts`;

// FOR SHARE: if the password is being replaced, wait for that transaction and check
// the new hash. Without it the old row would still be read, and the new session
// would survive the change. In the other order, the change waits and deletes it.
const CREATE_SESSION = `
  INSERT INTO sessions (token_hash, user_id, expires_at)
  SELECT $1, id, $3 FROM users WHERE id = $2 AND password_hash = $4 FOR SHARE`;

// The role is written in the statement: it is one of two constants, never an input.
// No row comes back for a user with another role, which is left as it is.
const saveUserSql = (role: Role) => `
  INSERT INTO users (username, password_hash, role) VALUES ($1, $2, '${role}')
  ON CONFLICT (username) DO UPDATE SET password_hash = excluded.password_hash
    WHERE users.role = '${role}'
  RETURNING id`;

const SAVE_ADMIN = saveUserSql('admin');
const SAVE_OPERATOR = saveUserSql('operator');

export function createPostgresAccessStore(pool: Pool): AccessStore & OperatorStore {
  // Creates the user or replaces the password, dropping their sessions and attempts.
  const saveUser = async (sql: string, username: string, passwordHash: string) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query<{ id: number }>(sql, [username, passwordHash]);
      if (rows.length === 0) {
        throw new Error(`"${username}" exists with another role: nothing was changed`);
      }
      await client.query('DELETE FROM sessions WHERE user_id = $1', [rows[0].id]);
      await client.query('DELETE FROM login_attempts WHERE username = $1', [username]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  };

  return {
    countLoginAttempt: async (username, now, windowMs) => {
      const windowStart = new Date(now.getTime() - windowMs);
      const { rows } = await pool.query<{ attempts: number }>(COUNT_ATTEMPT, [username, now, windowStart]);
      return rows[0].attempts;
    },

    clearLoginAttempts: async (username, now, windowMs) => {
      const windowStart = new Date(now.getTime() - windowMs);
      await pool.query('DELETE FROM login_attempts WHERE username = $1 OR first_at <= $2', [username, windowStart]);
    },

    findUserByUsername: async (username) => {
      const { rows } = await pool.query<User>(
        'SELECT id, username, password_hash AS "passwordHash", role FROM users WHERE username = $1',
        [username],
      );
      return rows[0];
    },

    createSession: async ({ tokenHash, userId, expiresAt }, passwordHash) => {
      const { rowCount } = await pool.query(CREATE_SESSION, [tokenHash, userId, expiresAt, passwordHash]);
      return rowCount === 1;
    },

    findSession: async (tokenHash) => {
      const { rows } = await pool.query<SessionOwner>(
        `SELECT u.username, u.role, s.expires_at AS "expiresAt"
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1`,
        [tokenHash],
      );
      return rows[0];
    },

    deleteSession: async (tokenHash) => {
      await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
    },

    deleteExpiredSessions: async (now) => {
      await pool.query('DELETE FROM sessions WHERE expires_at <= $1', [now]);
    },

    saveAdmin: (username, passwordHash) => saveUser(SAVE_ADMIN, username, passwordHash),

    saveOperator: (username, passwordHash) => saveUser(SAVE_OPERATOR, username, passwordHash),
  };
}
