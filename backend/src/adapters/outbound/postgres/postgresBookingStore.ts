import type { Pool } from 'pg';
import type { BookedVisit } from '../../../domain/bookings';
import type { BookingStore, SavedBooking } from '../../../ports/bookingStore';

// Days go in and come out as text: a Date would depend on the time zone of the server.
const FIND_BY_REQUEST_ID = `
  SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, language, lines, total, code,
    guides.first_name AS "guideName"
  FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id
  WHERE request_id = $1`;

// Summed here, so that the rows do not grow with the bookings: per slot, one per guide and one without.
// `bookings.day`, since `day` is also the name of the text in the result.
const FIND_CONFIRMED = `
  SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, guide_id AS "guideId",
    sum((line->>'participants')::int)::int AS people
  FROM bookings CROSS JOIN LATERAL jsonb_array_elements(lines) AS line
  WHERE status = 'confirmed' AND day BETWEEN $1 AND $2
  GROUP BY bookings.day, start_time, guide_id`;

const CREATE = `
  INSERT INTO bookings (request_id, day, start_time, language, guide_id, contact_name, contact_email,
    contact_phone, lines, total, status, payment_status, code)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`;

export function createPostgresBookingStore(pool: Pick<Pool, 'query'>): BookingStore {
  return {
    findByRequestId: async (requestId) => {
      const { rows } = await pool.query<SavedBooking>(FIND_BY_REQUEST_ID, [requestId]);
      return rows[0];
    },

    findConfirmed: async (from, to) => {
      const { rows } = await pool.query<BookedVisit>(FIND_CONFIRMED, [from, to]);
      return rows;
    },

    create: async (booking) => {
      const { requestId, day, start, language, guideId, contact, lines, total, status, paymentStatus, code } = booking;
      try {
        await pool.query(CREATE, [
          requestId,
          day,
          start,
          language,
          guideId,
          contact.name,
          contact.email,
          contact.phone,
          JSON.stringify(lines),
          total,
          status,
          paymentStatus,
          code,
        ]);
      } catch (error) {
        // The messages of PostgreSQL can quote the values, personal data and booking code included: only the
        // error code and the constraint go on.
        const { code: errorCode, constraint } = error as { code?: string; constraint?: string };
        // No `cause`: it would carry those values along.
        // eslint-disable-next-line preserve-caught-error
        throw new Error(`Booking not saved: ${errorCode ?? 'no code'} ${constraint ?? ''}`.trim());
      }
    },
  };
}
