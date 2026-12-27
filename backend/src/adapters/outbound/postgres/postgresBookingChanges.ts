import type { PoolClient } from 'pg';
import type { BookingChanges, StoredBooking } from '../../../ports/bookingChanges';

const FIND_BY_ID = `
  SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, status = 'cancelled' AS cancelled
  FROM bookings WHERE id = $1`;

const CANCEL = "UPDATE bookings SET status = 'cancelled' WHERE id = $1";

/** On the client of a transaction only: what it reads must not change before it writes. */
export function createPostgresBookingChanges(client: Pick<PoolClient, 'query'>): BookingChanges {
  return {
    findById: async (id) => {
      const { rows } = await client.query<StoredBooking>(FIND_BY_ID, [id]);
      return rows[0];
    },

    cancel: async (id) => {
      await client.query(CANCEL, [id]);
    },
  };
}
