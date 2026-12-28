import type { Pool } from 'pg';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import {
  createPostgresBookingChanges,
  createPostgresBookingEdits,
  createPostgresBookingReassignments,
} from './postgresBookingChanges';
import { createPostgresBookingStore } from './postgresBookingStore';
import { createPostgresCalendarStore } from './postgresCalendarStore';
import { createPostgresGuideStore } from './postgresGuideStore';
import { createPostgresPricesAndLimitsStore } from './postgresPricesAndLimitsStore';

/**
 * One writer at a time: whoever comes second waits, then reads what the first one wrote. Reads outside
 * a transaction do not wait. The lock must be a statement of its own, before any read, and the isolation
 * READ COMMITTED: otherwise the reads would see the data of before the wait.
 */
// Shorter than the query limit of the pool: the database gives up first, and the connection stays usable.
const LOCK_TIMEOUT = "SET LOCAL lock_timeout = '1500ms'";
const LOCK = 'LOCK TABLE bookings IN SHARE ROW EXCLUSIVE MODE';

export function createPostgresTransaction(pool: Pool): InTransaction<ChangeStores> {
  return async (work) => {
    const client = await pool.connect();
    let broken = false;
    try {
      await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      await client.query(LOCK_TIMEOUT);
      await client.query(LOCK);
      const result = await work({
        bookings: createPostgresBookingStore(client),
        changes: createPostgresBookingChanges(client),
        edits: createPostgresBookingEdits(client),
        reassignments: createPostgresBookingReassignments(client),
        calendar: createPostgresCalendarStore(client),
        guides: createPostgresGuideStore(client),
        pricesAndLimits: createPostgresPricesAndLimitsStore(client),
      });
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {
        broken = true;
      });
      throw error;
    } finally {
      // A connection left inside a transaction would keep the lock: it is closed, not put back.
      client.release(broken);
    }
  };
}
