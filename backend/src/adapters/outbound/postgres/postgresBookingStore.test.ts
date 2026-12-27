import type { Pool } from 'pg';
import type { NewBooking } from '../../../ports/bookingStore';
import { createPostgresBookingStore } from './postgresBookingStore';

// A fake client: no unit test talks to a real database.
function fakePool(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { store: createPostgresBookingStore({ query } as unknown as Pool), query };
}

const sqlOf = (query: jest.Mock) => String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim();

const booking: NewBooking = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  language: 'it',
  guideId: 7,
  contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '333 1234567' },
  lines: [{ tariff: 'disability', participants: 1, ticketPrice: 0, guideFee: 500 }],
  total: 500,
  status: 'confirmed',
  paymentStatus: 'paid',
  code: '7K3M-9QXT-2BFW',
};

describe('PostgreSQL booking store', () => {
  it('finds the booking of a request, with the day as text and the first name of the guide', async () => {
    const saved = { day: '2027-01-13', guideName: 'Maria', code: booking.code };
    const { store, query } = fakePool([saved]);

    await expect(store.findByRequestId(booking.requestId)).resolves.toEqual(saved);
    expect(sqlOf(query)).toBe(
      `SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, language, lines, total, code, ` +
        "status = 'cancelled' AS cancelled, " +
        'guides.first_name AS "guideName" FROM bookings LEFT JOIN guides ON guides.id = bookings.guide_id ' +
        'WHERE request_id = $1',
    );
    expect(query.mock.calls[0][1]).toEqual([booking.requestId]);
  });

  it('finds nothing for a request never made', async () => {
    await expect(fakePool().store.findByRequestId(booking.requestId)).resolves.toBeUndefined();
  });

  it('reads the confirmed bookings between two days, with or without a guide, and their people', async () => {
    const booked = [{ day: '2027-01-13', start: '10:00', guideId: null, people: 4 }];
    const { store, query } = fakePool(booked);

    await expect(store.findConfirmed('2027-01-12', '2027-04-12')).resolves.toEqual(booked);
    expect(sqlOf(query)).toBe(
      `SELECT to_char(day, 'YYYY-MM-DD') AS day, start_time AS start, guide_id AS "guideId", ` +
        `sum((line->>'participants')::int)::int AS people ` +
        `FROM bookings CROSS JOIN LATERAL jsonb_array_elements(lines) AS line ` +
        `WHERE status = 'confirmed' AND day BETWEEN $1 AND $2 GROUP BY bookings.day, start_time, guide_id`,
    );
    expect(query.mock.calls[0][1]).toEqual(['2027-01-12', '2027-04-12']);
  });

  it('inserts a booking with every value as a parameter and the lines as JSON', async () => {
    const { store, query } = fakePool();

    await store.create(booking);

    expect(sqlOf(query)).toBe(
      'INSERT INTO bookings (request_id, day, start_time, language, guide_id, contact_name, contact_email, ' +
        'contact_phone, lines, total, status, payment_status, code) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)',
    );
    expect(query.mock.calls[0][1]).toEqual([
      booking.requestId,
      '2027-01-13',
      '10:00',
      'it',
      7,
      'Anna Prova',
      'anna@example.com',
      '333 1234567',
      '[{"tariff":"disability","participants":1,"ticketPrice":0,"guideFee":500}]',
      500,
      'confirmed',
      'paid',
      booking.code,
    ]);
  });

  it.each([
    [{ code: '23505', constraint: 'bookings_one_group_per_guide' }, 'Booking not saved: 23505 bookings_one_group_per_guide'],
    [{}, 'Booking not saved: no code'],
  ])('fails with the codes only, without the values the database quotes (%j)', async (codes, message) => {
    const { store, query } = fakePool();
    query.mockRejectedValue(
      Object.assign(new Error('invalid input: "Anna Prova", "anna@example.com", "disability"'), codes),
    );

    const failure = await store.create(booking).catch((error: Error) => error);

    expect(failure).toStrictEqual(new Error(message));
  });

  it('keeps the code out of the failure, when the database quotes it refusing a double one', async () => {
    const { store, query } = fakePool();
    query.mockRejectedValue(
      Object.assign(new Error(`Key (code)=(${booking.code}) already exists.`), {
        code: '23505',
        constraint: 'bookings_code_key',
      }),
    );

    const failure = await store.create(booking).catch((error: Error) => error);

    expect(failure).toStrictEqual(new Error('Booking not saved: 23505 bookings_code_key'));
  });
});
