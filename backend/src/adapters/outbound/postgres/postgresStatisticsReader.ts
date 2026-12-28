import type { Pool } from 'pg';
import type { StatisticsBooking } from '../../../domain/statistics';
import type { StatisticsReader } from '../../../ports/statisticsReader';

// Only what is added up: no contact, code or request. The month comes out as text, like the days.
const FIND_CONFIRMED = `
  SELECT to_char(day, 'YYYY-MM') AS month, language,
    CASE WHEN guides.id IS NOT NULL
      THEN json_build_object('id', guides.id, 'firstName', guides.first_name, 'lastName', guides.last_name)
    END AS guide, lines, total
  FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id
  WHERE status = 'confirmed' AND day BETWEEN $1 AND $2`;

export function createPostgresStatisticsReader(pool: Pick<Pool, 'query'>): StatisticsReader {
  return {
    findConfirmed: async (from, to) => {
      const { rows } = await pool.query<StatisticsBooking>(FIND_CONFIRMED, [from, to]);
      return rows;
    },
  };
}
