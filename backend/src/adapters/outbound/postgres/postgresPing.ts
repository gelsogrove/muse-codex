import { Pool } from 'pg';
import type { DatabasePing } from '../../../ports/databasePing';

/** An unreachable database must make the request fail, not hang. */
const TIMEOUT_MS = 2000;

export function createPool(connectionString: string, max?: number): Pool {
  const pool = new Pool({
    connectionString,
    max,
    connectionTimeoutMillis: TIMEOUT_MS,
    query_timeout: TIMEOUT_MS,
  });
  // Without a listener, a connection dropped by the database stops the process. The pool removes its own
  // while a connection is in use, so every new one gets one that stays.
  pool.on('connect', (client) => {
    client.on('error', (error) => console.error('Database connection lost:', error.message));
  });
  // For an idle connection the pool raises the same error again: it has been logged already.
  pool.on('error', () => {});
  return pool;
}

export function createPostgresPing(pool: Pool): DatabasePing {
  return {
    ping: async () => {
      try {
        await pool.query('SELECT 1');
      } catch (error) {
        // Some connection errors have an empty message but still carry a code.
        const { message, code } = error as NodeJS.ErrnoException;
        console.error('Database ping failed:', message || code);
        throw error;
      }
    },
  };
}
