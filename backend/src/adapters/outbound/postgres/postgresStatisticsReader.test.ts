import type { Pool } from 'pg';
import { createPostgresStatisticsReader } from './postgresStatisticsReader';

// A fake client: no unit test talks to a real database.
function fakePool(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { reader: createPostgresStatisticsReader({ query } as unknown as Pool), query };
}

describe('PostgreSQL statistics reader', () => {
  it('reads the confirmed bookings between two days, included, without anything of who booked', async () => {
    const rows = [{ month: '2027-01' }];
    const { reader, query } = fakePool(rows);

    await expect(reader.findConfirmed('2027-01-01', '2027-01-31')).resolves.toEqual(rows);
    expect(String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim()).toBe(
      "SELECT to_char(day, 'YYYY-MM') AS month, language, CASE WHEN guides.id IS NOT NULL THEN " +
        "json_build_object('id', guides.id, 'firstName', guides.first_name, 'lastName', guides.last_name) " +
        'END AS guide, lines, total FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id ' +
        "WHERE status = 'confirmed' AND day BETWEEN $1 AND $2",
    );
    expect(query.mock.calls[0][1]).toEqual(['2027-01-01', '2027-01-31']);
  });
});
