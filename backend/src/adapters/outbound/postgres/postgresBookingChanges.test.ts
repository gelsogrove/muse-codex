import type { Pool, PoolClient } from 'pg';
import { createPostgresBookingChanges } from './postgresBookingChanges';
import { createPostgresTransaction } from './postgresTransaction';

// A fake client: no unit test talks to a real database.
function fakeClient(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { changes: createPostgresBookingChanges({ query } as unknown as PoolClient), query };
}

const oneLine = (sql: unknown) => String(sql).replace(/\s+/g, ' ').trim();

describe('PostgreSQL booking changes', () => {
  it('reads when the visit of a booking is, and whether it is cancelled, and nothing of who booked', async () => {
    const saved = { day: '2027-01-12', start: '10:00', cancelled: false };
    const { changes, query } = fakeClient([saved]);

    await expect(changes.findById(41)).resolves.toEqual(saved);
    expect(oneLine(query.mock.calls[0][0])).toBe(
      "SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, status = 'cancelled' AS cancelled " +
        'FROM bookings WHERE id = $1',
    );
    expect(query.mock.calls[0][1]).toEqual([41]);
  });

  it('finds nothing for a number that no booking has', async () => {
    await expect(fakeClient().changes.findById(999)).resolves.toBeUndefined();
  });

  // Guide and seats are free because every count takes the confirmed bookings only.
  it('cancels by changing the status only: the booking, its code and its payment stay', async () => {
    const { changes, query } = fakeClient();

    await changes.cancel(41);

    expect(oneLine(query.mock.calls[0][0])).toBe("UPDATE bookings SET status = 'cancelled' WHERE id = $1");
    expect(query.mock.calls[0][1]).toEqual([41]);
  });

  it('is given to the work of a transaction, on its connection', async () => {
    const query = jest.fn().mockResolvedValue({ rows: [] });
    const connect = jest.fn().mockResolvedValue({ query, release: jest.fn() });
    const inTransaction = createPostgresTransaction({ connect } as unknown as Pool);

    await inTransaction(({ changes }) => changes.cancel(41));

    expect(query.mock.calls.map(([sql]) => oneLine(sql)).slice(-2)).toEqual([
      "UPDATE bookings SET status = 'cancelled' WHERE id = $1",
      'COMMIT',
    ]);
  });
});
