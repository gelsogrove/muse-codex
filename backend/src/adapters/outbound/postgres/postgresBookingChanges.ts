import type { PoolClient } from 'pg';
import type { GuidedVisit } from '../../../domain/bookings';
import type {
  BookingChanges,
  BookingEdits,
  BookingReassignments,
  EditableBooking,
  StoredBooking,
} from '../../../ports/bookingChanges';
import { savingError } from './savingError';

const FIND_BY_ID = `
  SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, status = 'cancelled' AS cancelled
  FROM bookings WHERE id = $1`;

const FIND_TO_EDIT = `
  SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, status = 'cancelled' AS cancelled,
    guide_id AS "guideId", language, lines
  FROM bookings WHERE id = $1`;

const UPDATE = `
  UPDATE bookings SET day = $2, start_time = $3, language = $4, guide_id = $5, contact_name = $6,
    contact_email = $7, contact_phone = $8, lines = $9, total = $10
  WHERE id = $1`;

const FIND_BY_GUIDE = `
  SELECT id AS "bookingId", to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, language,
    contact_name AS "contactName"
  FROM bookings WHERE guide_id = $1 AND status = 'confirmed' AND day >= $2`;

const SET_GUIDE = 'UPDATE bookings SET guide_id = $2 WHERE id = $1';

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

/** On the client of a transaction only, like the changes above. */
export function createPostgresBookingEdits(client: Pick<PoolClient, 'query'>): BookingEdits {
  return {
    findById: async (id) => {
      const { rows } = await client.query<EditableBooking>(FIND_TO_EDIT, [id]);
      return rows[0];
    },

    update: async (id, { day, start, language, guideId, contact, lines, total }) => {
      try {
        await client.query(UPDATE, [
          id,
          day,
          start,
          language,
          guideId,
          contact.name,
          contact.email,
          contact.phone,
          JSON.stringify(lines),
          total,
        ]);
      } catch (error) {
        throw savingError(error);
      }
    },
  };
}

/** On the client of a transaction only, like the changes above. */
export function createPostgresBookingReassignments(client: Pick<PoolClient, 'query'>): BookingReassignments {
  return {
    findByGuide: async (guideId, fromDay) => {
      const { rows } = await client.query<GuidedVisit>(FIND_BY_GUIDE, [guideId, fromDay]);
      return rows;
    },

    setGuide: async (bookingId, guideId) => {
      try {
        await client.query(SET_GUIDE, [bookingId, guideId]);
      } catch (error) {
        throw savingError(error);
      }
    },
  };
}
