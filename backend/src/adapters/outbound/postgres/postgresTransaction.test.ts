import type { Pool } from 'pg';
import { createPostgresTransaction } from './postgresTransaction';

const BEGIN = 'BEGIN ISOLATION LEVEL READ COMMITTED';
const TIMEOUT = "SET LOCAL lock_timeout = '1500ms'";
const LOCK = 'LOCK TABLE bookings IN SHARE ROW EXCLUSIVE MODE';

// A fake client: no unit test talks to a real database.
function setup(failing: string[] = []) {
  const query = jest.fn(async (sql: string) => {
    if (failing.includes(sql)) {
      throw new Error(`failed: ${sql}`);
    }
    return { rows: [], rowCount: 1 };
  });
  const release = jest.fn();
  const connect = jest.fn().mockResolvedValue({ query, release });
  const inTransaction = createPostgresTransaction({ connect } as unknown as Pool);
  const statements = () => query.mock.calls.map(([sql]) => sql.replace(/\s+/g, ' ').trim());
  return { inTransaction, statements, release };
}

describe('PostgreSQL transaction', () => {
  it('locks before the work reads anything, commits and gives the connection back', async () => {
    const { inTransaction, statements, release } = setup();

    await expect(
      inTransaction(async ({ calendar }) => {
        await calendar.findDays('2027-01-13', '2027-01-13');
        return 'done';
      }),
    ).resolves.toBe('done');

    expect(statements()).toEqual([BEGIN, TIMEOUT, LOCK, expect.stringContaining('FROM calendar_days'), 'COMMIT']);
    expect(release).toHaveBeenCalledWith(false);
  });

  it('gives the work stores that all use the same connection', async () => {
    const { inTransaction, statements } = setup();

    await inTransaction(async ({ bookings, calendar, guides, pricesAndLimits }) => {
      await bookings.findConfirmed('2027-01-13', '2027-01-13');
      await calendar.getSettings();
      await guides.findAll();
      await pricesAndLimits.get();
    });

    expect(statements()).toEqual([
      BEGIN,
      TIMEOUT,
      LOCK,
      expect.stringContaining('FROM bookings'),
      expect.stringContaining('FROM calendar_settings'),
      expect.stringContaining('FROM guides'),
      expect.stringContaining('FROM prices_and_limits'),
      'COMMIT',
    ]);
  });

  it('rolls back and passes the error on when the work fails', async () => {
    const { inTransaction, statements, release } = setup();
    const failure = new Error('refused');

    await expect(inTransaction(() => Promise.reject(failure))).rejects.toBe(failure);

    expect(statements()).toEqual([BEGIN, TIMEOUT, LOCK, 'ROLLBACK']);
    expect(release).toHaveBeenCalledWith(false);
  });

  it.each([BEGIN, TIMEOUT, LOCK, 'COMMIT'])('rolls back when "%s" fails', async (statement) => {
    const { inTransaction, statements, release } = setup([statement]);

    await expect(inTransaction(async () => {})).rejects.toThrow(`failed: ${statement}`);

    expect(statements().at(-1)).toBe('ROLLBACK');
    expect(release).toHaveBeenCalledWith(false);
  });

  it('destroys the connection when the rollback fails too, keeping the first error', async () => {
    const { inTransaction, release } = setup(['ROLLBACK']);

    await expect(inTransaction(() => Promise.reject(new Error('refused')))).rejects.toThrow('refused');

    expect(release).toHaveBeenCalledWith(true);
  });
});
