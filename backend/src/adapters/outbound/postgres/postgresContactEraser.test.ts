import type { Pool } from 'pg';
import { createPostgresContactEraser } from './postgresContactEraser';

// A fake client: no unit test talks to a real database.
function fakePool(result: object | Error) {
  const query = jest.fn();
  if (result instanceof Error) {
    query.mockRejectedValue(result);
  } else {
    query.mockResolvedValue(result);
  }
  return { eraser: createPostgresContactEraser({ query } as unknown as Pool), query };
}

describe('PostgreSQL contact eraser', () => {
  it('empties only the three contact fields, of every booking before the day whatever its status', async () => {
    const { eraser, query } = fakePool({ rowCount: 3 });

    await expect(eraser.eraseBefore('2027-03-11')).resolves.toBe(3);
    expect(query).toHaveBeenCalledTimes(1);
    expect(String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim()).toBe(
      "UPDATE bookings SET contact_name = '', contact_email = '', contact_phone = '' " +
        "WHERE day < $1 AND (contact_name <> '' OR contact_email <> '' OR contact_phone <> '')",
    );
    expect(query.mock.calls[0][1]).toEqual(['2027-03-11']);
  });

  it('lets on only the error code, without the values quoted by the database', async () => {
    const failure = Object.assign(new Error('Failing row contains (Anna Prova, anna.prova@example.com)'), {
      code: '57014',
      detail: 'Key (contact_phone)=(+39 333 1234567)',
    });
    const { eraser } = fakePool(failure);

    const error: Error = await eraser.eraseBefore('2027-03-11').then(
      () => new Error('not rejected'),
      (rejected: Error) => rejected,
    );

    expect(error.message).toBe('Booking not saved: 57014');
    expect(error.cause).toBeUndefined();
  });
});
