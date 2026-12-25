import type { Pool } from 'pg';
import { type CalendarSettings, INITIAL_CALENDAR } from '../../../domain/calendar';
import type { CalendarDayChoice, CalendarStore } from '../../../ports/calendarStore';

const SAVE_SETTINGS = `
  INSERT INTO calendar_settings (id, settings) VALUES (true, $1)
  ON CONFLICT (id) DO UPDATE SET settings = excluded.settings`;

// As text: the driver would turn a date into a Date at midnight of the server's time zone.
const FIND_DAYS = `
  SELECT to_char(day, 'YYYY-MM-DD') AS day, open FROM calendar_days
  WHERE day BETWEEN $1 AND $2`;

const SAVE_DAY = `
  INSERT INTO calendar_days (day, open) VALUES ($1, $2)
  ON CONFLICT (day) DO UPDATE SET open = excluded.open`;

export function createPostgresCalendarStore(pool: Pick<Pool, 'query'>): CalendarStore {
  return {
    getSettings: async () => {
      const { rows } = await pool.query<{ settings: CalendarSettings }>('SELECT settings FROM calendar_settings');
      return rows[0]?.settings ?? INITIAL_CALENDAR;
    },

    saveSettings: async (settings) => {
      await pool.query(SAVE_SETTINGS, [JSON.stringify(settings)]);
    },

    findDays: async (from, to) => {
      const { rows } = await pool.query<CalendarDayChoice>(FIND_DAYS, [from, to]);
      return rows;
    },

    saveDay: async (day, open) => {
      await pool.query(SAVE_DAY, [day, open]);
    },

    deleteDay: async (day) => {
      await pool.query('DELETE FROM calendar_days WHERE day = $1', [day]);
    },
  };
}
