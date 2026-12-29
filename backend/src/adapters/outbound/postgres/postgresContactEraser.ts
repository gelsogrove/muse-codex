import type { Pool } from 'pg';
import type { ContactEraser } from '../../../ports/contactEraser';
import { savingError } from './savingError';

// One statement: all or nothing, and run again it changes nothing. The personal data is never read.
const ERASE_BEFORE = `
  UPDATE bookings SET contact_name = '', contact_email = '', contact_phone = ''
  WHERE day < $1 AND (contact_name <> '' OR contact_email <> '' OR contact_phone <> '')`;

export function createPostgresContactEraser(pool: Pick<Pool, 'query'>): ContactEraser {
  return {
    eraseBefore: async (day) => {
      const { rowCount } = await pool.query(ERASE_BEFORE, [day]).catch((error: unknown) => {
        throw savingError(error);
      });
      return rowCount ?? 0;
    },
  };
}
