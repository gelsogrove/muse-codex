import type { Pool } from 'pg';
import type { Guide, GuideDetails } from '../../../domain/guides';
import type { GuideStore } from '../../../ports/guideStore';

const FIND_ALL = `
  SELECT id, first_name AS "firstName", last_name AS "lastName", phone, email, languages, active,
    availability, absences
  FROM guides ORDER BY id`;

const CREATE = `
  INSERT INTO guides (first_name, last_name, phone, email, languages, availability, absences, active)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`;

const UPDATE = `
  UPDATE guides SET first_name = $1, last_name = $2, phone = $3, email = $4, languages = $5,
    availability = $6, absences = $7
  WHERE id = $8`;

// The lists of objects go in as JSON text: the driver would write an array as a PostgreSQL array.
function valuesOf({ firstName, lastName, phone, email, languages, availability, absences }: GuideDetails) {
  return [firstName, lastName, phone, email, languages, JSON.stringify(availability), JSON.stringify(absences)];
}

export function createPostgresGuideStore(pool: Pick<Pool, 'query'>): GuideStore {
  return {
    findAll: async () => {
      const { rows } = await pool.query<Guide>(FIND_ALL);
      return rows;
    },

    create: async (guide) => {
      await pool.query(CREATE, [...valuesOf(guide), guide.active]);
    },

    update: async (id, details) => {
      const { rowCount } = await pool.query(UPDATE, [...valuesOf(details), id]);
      return rowCount === 1;
    },

    setActive: async (id, active) => {
      const { rowCount } = await pool.query('UPDATE guides SET active = $1 WHERE id = $2', [active, id]);
      return rowCount === 1;
    },
  };
}
