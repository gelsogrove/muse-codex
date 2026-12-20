import { createPool, createPostgresPing } from './postgresPing';

function testDatabaseUrl(): string {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) {
    throw new Error('DATABASE_URL_TEST is not set: see docs/setup.md');
  }
  return url;
}

describe('PostgreSQL ping', () => {
  it('resolves when the database answers', async () => {
    const pool = createPool(testDatabaseUrl());

    await expect(createPostgresPing(pool).ping()).resolves.toBeUndefined();
    await pool.end();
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
