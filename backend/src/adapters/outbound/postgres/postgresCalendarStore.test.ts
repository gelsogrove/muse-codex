import type { Pool } from 'pg';
import { INITIAL_CALENDAR } from '../../../domain/calendar';
import { createPostgresCalendarStore } from './postgresCalendarStore';

// A fake client: no unit test talks to a real database.
function fakePool(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { store: createPostgresCalendarStore({ query } as unknown as Pool), query };
}

const sqlOf = (query: jest.Mock) => String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim();

describe('PostgreSQL calendar store', () => {
  it('returns the initial settings when nothing was saved', async () => {
    const { store } = fakePool();

    await expect(store.getSettings()).resolves.toEqual(INITIAL_CALENDAR);
  });

  it('returns the saved settings', async () => {
    const settings = { ...INITIAL_CALENDAR, specialClosures: ['08-15'] };
    const { store, query } = fakePool([{ settings }]);

    await expect(store.getSettings()).resolves.toEqual(settings);
    expect(sqlOf(query)).toBe('SELECT settings FROM calendar_settings');
  });

  it('keeps one row of settings, replaced by each save', async () => {
    const { store, query } = fakePool();

    await store.saveSettings(INITIAL_CALENDAR);

    expect(sqlOf(query)).toBe(
      'INSERT INTO calendar_settings (id, settings) VALUES (true, $1) ' +
        'ON CONFLICT (id) DO UPDATE SET settings = excluded.settings',
    );
    expect(query.mock.calls[0][1]).toEqual([JSON.stringify(INITIAL_CALENDAR)]);
  });

  it('reads the days between the two, both included, as text', async () => {
    const choices = [{ day: '2027-07-05', open: true }];
    const { store, query } = fakePool(choices);

    await expect(store.findDays('2027-07-01', '2027-07-31')).resolves.toEqual(choices);

    expect(sqlOf(query)).toBe(
      "SELECT to_char(day, 'YYYY-MM-DD') AS day, open FROM calendar_days WHERE day BETWEEN $1 AND $2",
    );
    expect(query.mock.calls[0][1]).toEqual(['2027-07-01', '2027-07-31']);
  });

  it('saves a day, replacing the previous choice', async () => {
    const { store, query } = fakePool();

    await store.saveDay('2027-07-06', false);

    expect(sqlOf(query)).toBe(
      'INSERT INTO calendar_days (day, open) VALUES ($1, $2) ON CONFLICT (day) DO UPDATE SET open = excluded.open',
    );
    expect(query.mock.calls[0][1]).toEqual(['2027-07-06', false]);
  });

  it('deletes only the given day', async () => {
    const { store, query } = fakePool();

    await store.deleteDay('2027-07-06');

    expect(query.mock.calls).toEqual([['DELETE FROM calendar_days WHERE day = $1', ['2027-07-06']]]);
  });
});
