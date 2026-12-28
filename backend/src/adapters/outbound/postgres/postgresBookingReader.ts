import type { Pool } from 'pg';
import type { BookingDetail, BookingReader, BookingRow } from '../../../ports/bookingReader';

const CANCELLED = "status = 'cancelled' AS cancelled";

// Without a guide there is no name either.
const guideAs = (id = '') => `
  CASE WHEN guides.id IS NOT NULL
    THEN json_build_object(${id}'firstName', guides.first_name, 'lastName', guides.last_name)
  END AS guide`;

const FIND_BY_DAY = `
  SELECT bookings.id, start_time AS start, contact_name AS "contactName", language, lines, total, ${CANCELLED}, entered_at IS NOT NULL AS entered, ${guideAs()}
  FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id
  WHERE day = $1
  ORDER BY cancelled, start_time, bookings.id`;

// Days and dates come out as text: a Date would depend on the time zone of the server. The day of the
// payment is the one of Rossano.
const FIND_BY_ID = `
  SELECT bookings.id, to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, language, lines, total, code,
    json_build_object('name', contact_name, 'email', contact_email, 'phone', contact_phone) AS contact,
    to_char(paid_at AT TIME ZONE 'Europe/Rome', 'YYYY-MM-DD') AS "paidOn", ${CANCELLED}, ${guideAs("'id', guides.id, ")}
  FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id
  WHERE bookings.id = $1`;

const FIND_ID_BY_REQUEST_ID = 'SELECT id FROM bookings WHERE request_id = $1';

export function createPostgresBookingReader(pool: Pick<Pool, 'query'>): BookingReader {
  return {
    findByDay: async (day) => {
      const { rows } = await pool.query<BookingRow>(FIND_BY_DAY, [day]);
      return rows;
    },

    findById: async (id) => {
      const { rows } = await pool.query<BookingDetail>(FIND_BY_ID, [id]);
      return rows[0];
    },

    findIdByRequestId: async (requestId) => {
      const { rows } = await pool.query<{ id: number }>(FIND_ID_BY_REQUEST_ID, [requestId]);
      return rows[0]?.id;
    },
  };
}
