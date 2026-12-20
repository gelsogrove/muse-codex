import { Pool } from 'pg';
import type { DatabasePing } from '../../../ports/databasePing';

/** An unreachable database must make the request fail, not hang. */
const TIMEOUT_MS = 2000;

export function createPool(connectionString: string): Pool {
  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: TIMEOUT_MS,
    query_timeout: TIMEOUT_MS,
  });
  // Without a listener, a connection dropped by the database would stop the process.
  pool.on('error', (error) => console.error('Database connection lost:', error.message));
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
