import type { Pool } from 'pg';
import { createPostgresAccessStore } from './postgresAccessStore';

// A fake client: the real database is covered by the end-to-end test.
function fakeTransactionPool(failingSql?: string, savedRows: object[] = [{ id: 9 }]) {
  const query = jest.fn(async (sql: string) => {
    if (failingSql && sql.includes(failingSql)) {
      throw new Error('database error');
    }
    return { rows: savedRows };
  });
  const release = jest.fn();
  const connect = jest.fn().mockResolvedValue({ query, release });
  return { store: createPostgresAccessStore({ connect } as unknown as Pool), query, release };
}

describe('PostgreSQL access store, operators', () => {
  it('saves the operator and drops sessions and attempts in one transaction', async () => {
    const { store, query, release } = fakeTransactionPool();

    await store.saveOperator('oscar', 'hash');

    expect(query.mock.calls).toEqual([
      ['BEGIN'],
      [expect.stringContaining("VALUES ($1, $2, 'operator')"), ['oscar', 'hash']],
      ['DELETE FROM sessions WHERE user_id = $1', [9]],
      ['DELETE FROM login_attempts WHERE username = $1', ['oscar']],
      ['COMMIT'],
    ]);
    expect(release).toHaveBeenCalled();
  });

  it('rolls back and releases the connection when saving the operator fails', async () => {
    const { store, query, release } = fakeTransactionPool('DELETE FROM sessions');

    await expect(store.saveOperator('oscar', 'hash')).rejects.toThrow('database error');
    expect(query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(query).not.toHaveBeenCalledWith('COMMIT');
    expect(release).toHaveBeenCalled();
  });

  it('changes nothing for a username that belongs to an administrator', async () => {
    const { store, query } = fakeTransactionPool(undefined, []);

    await expect(store.saveOperator('anna', 'hash')).rejects.toThrow('another role');

    expect(query.mock.calls).toEqual([
      ['BEGIN'],
      [expect.stringContaining("WHERE users.role = 'operator'"), ['anna', 'hash']],
      ['ROLLBACK'],
    ]);
  });
});
