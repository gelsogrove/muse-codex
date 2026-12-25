import type { Pool } from 'pg';
import type { Guide, GuideDetails } from '../../../domain/guides';
import { createPostgresGuideStore } from './postgresGuideStore';

// A fake client: no unit test talks to a real database.
function fakePool(rows: object[] = [], rowCount = 1) {
  const query = jest.fn().mockResolvedValue({ rows, rowCount });
  return { store: createPostgresGuideStore({ query } as unknown as Pool), query };
}

const sqlOf = (query: jest.Mock) => String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim();

const details: GuideDetails = {
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '333 1234567',
  email: 'maria@example.com',
  languages: ['it', 'en'],
  availability: [{ weekday: 2, start: '10:00' }],
  absences: [{ from: '2027-08-01', to: '2027-08-14' }],
};

const values = [
  'Maria',
  'Rossi',
  '333 1234567',
  'maria@example.com',
  ['it', 'en'],
  '[{"weekday":2,"start":"10:00"}]',
  '[{"from":"2027-08-01","to":"2027-08-14"}]',
];

describe('PostgreSQL guide store', () => {
  it('reads every guide with all its data', async () => {
    const guide: Guide = { id: 1, active: false, ...details };
    const { store, query } = fakePool([guide]);

    await expect(store.findAll()).resolves.toEqual([guide]);
    expect(sqlOf(query)).toBe(
      'SELECT id, first_name AS "firstName", last_name AS "lastName", phone, email, languages, active, ' +
        'availability, absences FROM guides ORDER BY id',
    );
  });

  it('inserts a guide, with the lists of the week and the absences as JSON', async () => {
    const { store, query } = fakePool();

    await store.create({ ...details, active: true });

    expect(sqlOf(query)).toBe(
      'INSERT INTO guides (first_name, last_name, phone, email, languages, availability, absences, active) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
    );
    expect(query.mock.calls[0][1]).toEqual([...values, true]);
  });

  it('replaces the details of one guide without touching its state', async () => {
    const { store, query } = fakePool();

    await expect(store.update(7, details)).resolves.toBe(true);

    expect(sqlOf(query)).toBe(
      'UPDATE guides SET first_name = $1, last_name = $2, phone = $3, email = $4, languages = $5, ' +
        'availability = $6, absences = $7 WHERE id = $8',
    );
    expect(query.mock.calls[0][1]).toEqual([...values, 7]);
  });

  it('changes only the state of one guide', async () => {
    const { store, query } = fakePool();

    await expect(store.setActive(7, false)).resolves.toBe(true);

    expect(sqlOf(query)).toBe('UPDATE guides SET active = $1 WHERE id = $2');
    expect(query.mock.calls[0][1]).toEqual([false, 7]);
  });

  it('tells that a guide to update does not exist', async () => {
    await expect(fakePool([], 0).store.update(7, details)).resolves.toBe(false);
  });

  it('tells that a guide to activate does not exist', async () => {
    await expect(fakePool([], 0).store.setActive(7, true)).resolves.toBe(false);
  });
});
