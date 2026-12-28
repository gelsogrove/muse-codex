import type { Pool } from 'pg';
import { createPostgresBookingReader } from './postgresBookingReader';

// A fake client: no unit test talks to a real database.
function fakePool(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { reader: createPostgresBookingReader({ query } as unknown as Pool), query };
}

const sqlOf = (query: jest.Mock) => String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim();

const GUIDE =
  "CASE WHEN guides.id IS NOT NULL THEN json_build_object('firstName', guides.first_name, 'lastName', " +
  'guides.last_name) END AS guide';

const CANCELLED = "status = 'cancelled' AS cancelled";

describe('PostgreSQL booking reader', () => {
  it('reads the bookings of a day, the cancelled last, by time and as they were made, without contacts or code', async () => {
    const rows = [{ id: 41 }];
    const { reader, query } = fakePool(rows);

    await expect(reader.findByDay('2027-01-12')).resolves.toEqual(rows);
    expect(sqlOf(query)).toBe(
      'SELECT bookings.id, start_time AS start, contact_name AS "contactName", language, lines, total, ' +
        `${CANCELLED}, entered_at IS NOT NULL AS entered, ${GUIDE} FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id ` +
        'WHERE day = $1 ORDER BY cancelled, start_time, bookings.id',
    );
    expect(query.mock.calls[0][1]).toEqual(['2027-01-12']);
  });

  it('reads one booking, cancelled or not, with the day of the payment in the time of Rossano', async () => {
    const saved = { id: 41, day: '2027-01-12' };
    const { reader, query } = fakePool([saved]);

    await expect(reader.findById(41)).resolves.toEqual(saved);
    expect(sqlOf(query)).toBe(
      "SELECT bookings.id, to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, language, lines, total, code, " +
        "json_build_object('name', contact_name, 'email', contact_email, 'phone', contact_phone) AS contact, " +
        `to_char(paid_at AT TIME ZONE 'Europe/Rome', 'YYYY-MM-DD') AS "paidOn", ${CANCELLED}, ` +
        `${GUIDE.replace('json_build_object(', "json_build_object('id', guides.id, ")} ` +
        'FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id WHERE bookings.id = $1',
    );
    expect(query.mock.calls[0][1]).toEqual([41]);
  });

  it('finds nothing for a number that no booking has', async () => {
    await expect(fakePool().reader.findById(999)).resolves.toBeUndefined();
  });
});

describe('PostgreSQL booking reader, the number of a request', () => {
  const requestId = '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60';

  it('reads the number only', async () => {
    const { reader, query } = fakePool([{ id: 43 }]);

    await expect(reader.findIdByRequestId(requestId)).resolves.toBe(43);
    expect(sqlOf(query)).toBe('SELECT id FROM bookings WHERE request_id = $1');
    expect(query.mock.calls[0][1]).toEqual([requestId]);
  });

  it('finds no number for a request never made', async () => {
    await expect(fakePool().reader.findIdByRequestId(requestId)).resolves.toBeUndefined();
  });
});
