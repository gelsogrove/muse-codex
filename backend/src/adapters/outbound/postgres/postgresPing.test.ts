import type { Pool } from 'pg';
import { createPool, createPostgresPing } from './postgresPing';

describe('PostgreSQL ping', () => {
  it('resolves when the database answers', async () => {
    // A fake client: the real database is covered by the end-to-end test.
    const query = jest.fn().mockResolvedValue({ rows: [] });

    await expect(createPostgresPing({ query } as unknown as Pool).ping()).resolves.toBeUndefined();
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('rejects and logs the reason when the database is not reachable', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    // Port 1 has no database listening.
    const pool = createPool('postgres://127.0.0.1:1/unreachable');

    await expect(createPostgresPing(pool).ping()).rejects.toThrow();
    expect(log).toHaveBeenCalledWith('Database ping failed:', expect.stringContaining('ECONNREFUSED'));

    log.mockRestore();
    await pool.end();
  });
});
