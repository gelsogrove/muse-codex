import type { Pool, PoolClient } from 'pg';
import { createPostgresBookingReassignments } from './postgresBookingChanges';
import { createPostgresTransaction } from './postgresTransaction';

// A fake client: no unit test talks to a real database.
function fakeClient(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { reassignments: createPostgresBookingReassignments({ query } as unknown as PoolClient), query };
}

const oneLine = (sql: unknown) => String(sql).replace(/\s+/g, ' ').trim();

describe('PostgreSQL booking reassignments', () => {
  it('reads the confirmed bookings of a guide from a day on, with the name of the contact only', async () => {
    const saved = { bookingId: 41, day: '2027-01-19', start: '10:00', language: 'it', contactName: 'Anna Verdi' };
    const { reassignments, query } = fakeClient([saved]);

    await expect(reassignments.findByGuide(3, '2027-01-12')).resolves.toEqual([saved]);

    expect(oneLine(query.mock.calls[0][0])).toBe(
      `SELECT id AS "bookingId", to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, language, ` +
        `contact_name AS "contactName" FROM bookings ` +
        `WHERE guide_id = $1 AND status = 'confirmed' AND day >= $2`,
    );
    expect(query.mock.calls[0][1]).toEqual([3, '2027-01-12']);
  });

  it('changes the guide of a booking and nothing else', async () => {
    const { reassignments, query } = fakeClient();

    await reassignments.setGuide(41, 7);

    expect(oneLine(query.mock.calls[0][0])).toBe('UPDATE bookings SET guide_id = $2 WHERE id = $1');
    expect(query.mock.calls[0][1]).toEqual([41, 7]);
  });

  it('gives only the code of the database when a move cannot be saved', async () => {
    const { reassignments, query } = fakeClient();
    query.mockRejectedValue({ code: '23505', constraint: 'bookings_one_group_per_guide', detail: 'Anna Verdi' });

    await expect(reassignments.setGuide(41, 7)).rejects.toThrow(
      /^Booking not saved: 23505 bookings_one_group_per_guide$/,
    );
  });

  it('is given to the work of a transaction, on its connection', async () => {
    const query = jest.fn().mockResolvedValue({ rows: [] });
    const connect = jest.fn().mockResolvedValue({ query, release: jest.fn() });
    const inTransaction = createPostgresTransaction({ connect } as unknown as Pool);

    await inTransaction(({ reassignments }) => reassignments.setGuide(41, 7));

    expect(query.mock.calls.map(([sql]) => oneLine(sql)).slice(-2)).toEqual([
      'UPDATE bookings SET guide_id = $2 WHERE id = $1',
      'COMMIT',
    ]);
  });
});
