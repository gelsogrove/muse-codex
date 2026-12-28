import type { Pool } from 'pg';
import { createPostgresEntranceStore } from './postgresEntranceStore';

// A fake client: no unit test talks to a real database.
function fakePool(result: { rows?: object[]; rowCount?: number } = {}) {
  const query = jest.fn().mockResolvedValue({ rows: [], rowCount: 0, ...result });
  return { store: createPostgresEntranceStore({ query } as unknown as Pool), query };
}

const sqlOf = (query: jest.Mock) => String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim();

const CODE = '7K3M-9QXT-2BFW';
const visit = { id: 41, day: '2027-01-12', start: '10:00' };
const AT = new Date('2027-01-12T09:00:00Z');

describe('PostgreSQL entrance store', () => {
  it('reads the booking of a code, with the name of the contact only', async () => {
    const row = { id: 41 };
    const { store, query } = fakePool({ rows: [row] });

    await expect(store.findByCode(CODE)).resolves.toEqual(row);
    expect(sqlOf(query)).toBe(
      "SELECT bookings.id, to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, status = 'cancelled' AS " +
        'cancelled, entered_at AS "enteredAt", contact_name AS "contactName", lines, CASE WHEN guides.id IS NOT ' +
        "NULL THEN json_build_object('firstName', guides.first_name, 'lastName', guides.last_name) END AS guide " +
        'FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id WHERE code = $1',
    );
    expect(query.mock.calls[0][1]).toEqual([CODE]);
  });

  it('finds nothing for a code that no booking has', async () => {
    await expect(fakePool().store.findByCode(CODE)).resolves.toBeUndefined();
  });

  it.each([
    [1, true],
    [0, false],
  ])('records the entrance with one conditional update: %i rows changed, %s', async (rowCount, recorded) => {
    const { store, query } = fakePool({ rowCount });

    await expect(store.register(visit, AT)).resolves.toBe(recorded);
    expect(query).toHaveBeenCalledTimes(1);
    expect(sqlOf(query)).toBe(
      'UPDATE bookings SET entered_at = $2 WHERE id = $1 AND entered_at IS NULL AND ' +
        "status = 'confirmed' AND day = $3 AND start_time = $4",
    );
    expect(query.mock.calls[0][1]).toEqual([41, AT, '2027-01-12', '10:00']);
  });

  it.each([
    ['reading', (store: ReturnType<typeof createPostgresEntranceStore>) => store.findByCode(CODE)],
    ['recording', (store: ReturnType<typeof createPostgresEntranceStore>) => store.register(visit, AT)],
  ])('keeps the values out of an error while %s', async (_case, run) => {
    const { store, query } = fakePool();
    query.mockRejectedValue(Object.assign(new Error(`invalid value ${CODE}`), { code: '22P02' }));

    const error: Error = await run(store).then(
      () => new Error('not refused'),
      (refusal) => refusal,
    );

    expect(error.message).toBe('Booking not saved: 22P02');
    expect(error.cause).toBeUndefined();
  });
});
