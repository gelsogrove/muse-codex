import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Client } from 'pg';

/** The same relative path works from backend/src and from the compiled dist/backend. */
export const MIGRATIONS_DIRECTORY = path.join(__dirname, '../../../../../backend/migrations');

const CONNECTION_TIMEOUT_MS = 10_000;

/** Applies the .sql files not yet recorded, in name order, each in its own transaction. */
export async function migrate(client: Client, directory: string): Promise<void> {
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)');
  const { rows } = await client.query<{ name: string }>('SELECT name FROM schema_migrations');
  const applied = new Set(rows.map((row) => row.name));
  const files = (await readdir(directory)).filter((name) => name.endsWith('.sql')).sort();

  for (const name of files.filter((file) => !applied.has(file))) {
    const sql = await readFile(path.join(directory, name), 'utf8');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }
}

export async function migrateDatabase(connectionString: string): Promise<void> {
  // A connection of its own: the query limit of the request pool would cut a long migration.
  const client = new Client({ connectionString, connectionTimeoutMillis: CONNECTION_TIMEOUT_MS });
  await client.connect();
  try {
    await migrate(client, MIGRATIONS_DIRECTORY);
  } finally {
    await client.end();
  }
}
