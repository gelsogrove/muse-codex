import type { Pool } from 'pg';
import type { EntranceBooking, EntranceStore } from '../../../ports/entranceStore';
import { savingError } from './savingError';

const FIND_BY_CODE = `
  SELECT bookings.id, to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, status = 'cancelled' AS cancelled,
    entered_at AS "enteredAt", contact_name AS "contactName", lines,
    CASE WHEN guides.id IS NOT NULL
      THEN json_build_object('firstName', guides.first_name, 'lastName', guides.last_name)
    END AS guide
  FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id
  WHERE code = $1`;

// One statement: of two together, the second waits for the first and then finds the entrance recorded. Status, day
// and start cover a cancellation or a move made in the meantime.
const REGISTER = `
  UPDATE bookings SET entered_at = $2
  WHERE id = $1 AND entered_at IS NULL AND status = 'confirmed' AND day = $3 AND start_time = $4`;

export function createPostgresEntranceStore(pool: Pick<Pool, 'query'>): EntranceStore {
  // The code is a parameter of these queries: an error must not carry it to the logs.
  const query = (sql: string, values: unknown[]) =>
    pool.query(sql, values).catch((error: unknown) => {
      throw savingError(error);
    });

  return {
    findByCode: async (code) => {
      const { rows } = await query(FIND_BY_CODE, [code]);
      return rows[0] as EntranceBooking | undefined;
    },

    register: async ({ id, day, start }, at) => {
      const { rowCount } = await query(REGISTER, [id, at, day, start]);
      return rowCount === 1;
    },
  };
}
