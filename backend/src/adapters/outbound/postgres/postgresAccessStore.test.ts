import type { Pool } from 'pg';
import { createPostgresAccessStore } from './postgresAccessStore';

const now = new Date('2026-12-23T10:00:00Z');

// A fake client: the real database is covered by the end-to-end test.
function fakePool(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { store: createPostgresAccessStore({ query } as unknown as Pool), query };
}

function fakeTransactionPool(failingSql?: string, savedRows: object[] = [{ id: 7 }]) {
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

describe('PostgreSQL access store', () => {
  it('counts an attempt with a single statement', async () => {
    const { store, query } = fakePool([{ attempts: 3 }]);

    await expect(store.countLoginAttempt('anna', now, 15 * 60 * 1000)).resolves.toBe(3);

    expect(query).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledWith(expect.stringMatching(/ON CONFLICT[\s\S]*RETURNING attempts/), [
      'anna',
      now,
      new Date('2026-12-23T09:45:00Z'),
    ]);
  });

  it('restarts the count after the window, without letting an attempt extend it', async () => {
    const { store, query } = fakePool([{ attempts: 1 }]);

    await store.countLoginAttempt('anna', now, 15 * 60 * 1000);

    const sql = query.mock.calls[0][0].replace(/\s+/g, ' ');
    expect(sql).toContain('attempts = CASE WHEN a.first_at <= $3 THEN 1 ELSE a.attempts + 1 END,');
    expect(sql).toContain('first_at = CASE WHEN a.first_at <= $3 THEN $2 ELSE a.first_at END RETURNING');
  });

  it('returns the user with that username', async () => {
    const user = { id: 7, username: 'anna', passwordHash: 'hash', role: 'admin' };
    const { store, query } = fakePool([user]);

    await expect(store.findUserByUsername('anna')).resolves.toEqual(user);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('WHERE username = $1'), ['anna']);
  });

  it('returns the owner of a session', async () => {
    const owner = { username: 'anna', role: 'admin', expiresAt: now };
    const { store, query } = fakePool([owner]);

    await expect(store.findSession('token-hash')).resolves.toEqual(owner);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('s.token_hash = $1'), ['token-hash']);
  });

  it('returns nothing for an unknown user or session', async () => {
    const { store } = fakePool();

    await expect(store.findUserByUsername('nobody')).resolves.toBeUndefined();
    await expect(store.findSession('unknown')).resolves.toBeUndefined();
  });

  it.each([
    [1, true],
    [0, false],
  ])('saves a session only if the password is still the verified one: %i row is %s', async (rowCount, saved) => {
    const query = jest.fn().mockResolvedValue({ rowCount, rows: [] });
    const store = createPostgresAccessStore({ query } as unknown as Pool);

    await expect(store.createSession({ tokenHash: 'token-hash', userId: 7, expiresAt: now }, 'hash')).resolves.toBe(
      saved,
    );

    expect(query.mock.calls[0][0].replace(/\s+/g, ' ')).toContain(
      'INSERT INTO sessions (token_hash, user_id, expires_at) ' +
        'SELECT $1, id, $3 FROM users WHERE id = $2 AND password_hash = $4 FOR SHARE',
    );
    expect(query.mock.calls[0][1]).toEqual(['token-hash', 7, now, 'hash']);
  });

  it('deletes a session and the expired ones', async () => {
    const { store, query } = fakePool();

    await store.deleteSession('token-hash');
    await store.deleteExpiredSessions(now);

    expect(query.mock.calls).toEqual([
      ['DELETE FROM sessions WHERE token_hash = $1', ['token-hash']],
      ['DELETE FROM sessions WHERE expires_at <= $1', [now]],
    ]);
  });

  it('clears the attempts of that username and every finished window in one statement', async () => {
    const { store, query } = fakePool();

    await store.clearLoginAttempts('anna', now, 15 * 60 * 1000);

    expect(query.mock.calls).toEqual([
      ['DELETE FROM login_attempts WHERE username = $1 OR first_at <= $2', ['anna', new Date('2026-12-23T09:45:00Z')]],
    ]);
  });

  it('saves the administrator and drops sessions and attempts in one transaction', async () => {
    const { store, query, release } = fakeTransactionPool();

    await store.saveAdmin('anna', 'hash');

    expect(query.mock.calls).toEqual([
      ['BEGIN'],
      [expect.stringContaining('INSERT INTO users'), ['anna', 'hash']],
      ['DELETE FROM sessions WHERE user_id = $1', [7]],
      ['DELETE FROM login_attempts WHERE username = $1', ['anna']],
      ['COMMIT'],
    ]);
    expect(release).toHaveBeenCalled();
  });

  it('rolls back and releases the connection when saving the administrator fails', async () => {
    const { store, query, release } = fakeTransactionPool('DELETE FROM sessions');

    await expect(store.saveAdmin('anna', 'hash')).rejects.toThrow('database error');
    expect(query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(query).not.toHaveBeenCalledWith('COMMIT');
    expect(release).toHaveBeenCalled();
  });

  it('changes nothing for an existing user with another role', async () => {
    const { store, query } = fakeTransactionPool(undefined, []);

    await expect(store.saveAdmin('oscar', 'hash')).rejects.toThrow('another role');

    expect(query.mock.calls).toEqual([
      ['BEGIN'],
      [expect.stringContaining("WHERE users.role = 'admin'"), ['oscar', 'hash']],
      ['ROLLBACK'],
    ]);
  });
});
