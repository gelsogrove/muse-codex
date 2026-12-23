import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client } from 'pg';
import { migrate, migrateDatabase, MIGRATIONS_DIRECTORY } from './migrate';

// The client of the library is replaced: no connection is opened.
const mockClient = { connect: jest.fn(), query: jest.fn(), end: jest.fn() };
jest.mock('pg', () => ({ Client: jest.fn(() => mockClient) }));

let directory: string;

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'migrations-'));
  // Written out of order on purpose.
  await writeFile(path.join(directory, '2026-02-01-second.sql'), 'SECOND');
  await writeFile(path.join(directory, '2026-01-01-first.sql'), 'FIRST');
  await writeFile(path.join(directory, 'notes.txt'), 'NOT SQL');
});

afterAll(() => rm(directory, { recursive: true }));

/** A fake client that records the statements and already has some migrations applied. */
function fakeClient(applied: string[] = [], failingStatement?: string) {
  const statements: string[] = [];
  const query = jest.fn(async (sql: string) => {
    statements.push(sql);
    if (sql === failingStatement) {
      throw new Error('syntax error');
    }
    return { rows: sql.startsWith('SELECT') ? applied.map((name) => ({ name })) : [] };
  });
  // The first two statements create and read the table of applied migrations.
  return { client: { query } as unknown as Client, query, changes: () => statements.slice(2) };
}

const record = 'INSERT INTO schema_migrations (name) VALUES ($1)';

describe('migrations', () => {
  it('applies every file in name order, each in its own transaction', async () => {
    const { client, query, changes } = fakeClient();

    await migrate(client, directory);

    expect(changes()).toEqual(['BEGIN', 'FIRST', record, 'COMMIT', 'BEGIN', 'SECOND', record, 'COMMIT']);
    expect(query).toHaveBeenCalledWith(record, ['2026-01-01-first.sql']);
    expect(query).toHaveBeenCalledWith(record, ['2026-02-01-second.sql']);
  });

  it('applies only the files not applied yet', async () => {
    const { client, changes } = fakeClient(['2026-01-01-first.sql']);

    await migrate(client, directory);

    expect(changes()).toEqual(['BEGIN', 'SECOND', record, 'COMMIT']);
  });

  it('changes nothing when the database is up to date', async () => {
    const { client, changes } = fakeClient(['2026-01-01-first.sql', '2026-02-01-second.sql']);

    await migrate(client, directory);

    expect(changes()).toEqual([]);
  });

  it('rolls back a failing migration, stops and reports the error', async () => {
    const { client, changes } = fakeClient([], 'FIRST');

    await expect(migrate(client, directory)).rejects.toThrow('syntax error');
    expect(changes()).toEqual(['BEGIN', 'FIRST', 'ROLLBACK']);
  });

  it('finds the migrations of the project', async () => {
    await expect(readdir(MIGRATIONS_DIRECTORY)).resolves.toContain('2026-12-23-access.sql');
  });
});

describe('migrations on a connection of their own', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockClient.query.mockResolvedValue({ rows: [] });
  });

  it('connects without a query limit, applies the migrations and closes', async () => {
    await migrateDatabase('postgres://database');

    expect(Client).toHaveBeenCalledWith({ connectionString: 'postgres://database', connectionTimeoutMillis: 10_000 });
    expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
    expect(mockClient.end).toHaveBeenCalledTimes(1);
  });

  it('closes the connection also when a migration fails', async () => {
    mockClient.query.mockRejectedValue(new Error('syntax error'));

    await expect(migrateDatabase('postgres://database')).rejects.toThrow('syntax error');
    expect(mockClient.end).toHaveBeenCalledTimes(1);
  });

  it('rejects when the database is not reachable', async () => {
    mockClient.connect.mockRejectedValueOnce(new Error('connection refused'));

    await expect(migrateDatabase('postgres://database')).rejects.toThrow('connection refused');
    expect(mockClient.query).not.toHaveBeenCalled();
  });
});
