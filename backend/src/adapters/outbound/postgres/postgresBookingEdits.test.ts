import type { PoolClient } from 'pg';
import { INITIAL_PRICES, priceBooking } from '../../../domain/pricing';
import { createPostgresBookingEdits } from './postgresBookingChanges';

// A fake client: no unit test talks to a real database.
function fakeClient(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { edits: createPostgresBookingEdits({ query } as unknown as PoolClient), query };
}

const oneLine = (sql: unknown) => String(sql).replace(/\s+/g, ' ').trim();

const booking = {
  day: '2027-01-13',
  start: '10:00',
  language: null,
  guideId: null,
  contact: { name: 'Anna Prova', email: '', phone: '+39 000 0000000' },
  lines: priceBooking({ full: 2 }, INITIAL_PRICES),
  total: 1400,
};

describe('PostgreSQL booking edits', () => {
  it('reads what a change depends on, and nothing of who booked', async () => {
    const saved = { day: '2027-01-13', start: '10:00', cancelled: false };
    const { edits, query } = fakeClient([saved]);

    await expect(edits.findById(41)).resolves.toEqual(saved);
    expect(oneLine(query.mock.calls[0][0])).toBe(
      "SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, status = 'cancelled' AS cancelled, " +
        'guide_id AS "guideId", language, lines FROM bookings WHERE id = $1',
    );
    expect(query.mock.calls[0][1]).toEqual([41]);
  });

  it('updates the visit, the contact and the total: code, request, status and payment stay', async () => {
    const { edits, query } = fakeClient();

    await edits.update(41, booking);

    expect(oneLine(query.mock.calls[0][0])).toBe(
      'UPDATE bookings SET day = $2, start_time = $3, language = $4, guide_id = $5, contact_name = $6, ' +
        'contact_email = $7, contact_phone = $8, lines = $9, total = $10 WHERE id = $1',
    );
    expect(query.mock.calls[0][1]).toEqual([
      41,
      '2027-01-13',
      '10:00',
      null,
      null,
      'Anna Prova',
      '',
      '+39 000 0000000',
      JSON.stringify(booking.lines),
      1400,
    ]);
  });

  it('lets no value of an error of the database go on', async () => {
    const { edits, query } = fakeClient();
    query.mockRejectedValue(
      Object.assign(new Error('Failing row contains (Anna Prova)'), { code: '23514', constraint: 'total_check' }),
    );

    await expect(edits.update(41, booking)).rejects.toStrictEqual(new Error('Booking not saved: 23514 total_check'));
  });
});
