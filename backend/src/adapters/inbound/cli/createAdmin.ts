/**
 * Creates an administrator, or replaces the password of an existing one:
 *   node dist/backend/adapters/inbound/cli/createAdmin.js <username>
 */
import { createAdmin } from '../../../application/createAdmin';
import { isValidUsername } from '../../../domain/access';
import { createPostgresAccessStore } from '../../outbound/postgres/postgresAccessStore';
import { createPool } from '../../outbound/postgres/postgresPing';

async function run(): Promise<void> {
  const username = process.argv[2];
  const databaseUrl = process.env.DATABASE_URL;
  if (!isValidUsername(username)) {
    throw new Error('Usage: createAdmin <username>, at most 100 characters');
  }
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set: see README.md');
  }

  const pool = createPool(databaseUrl);
  try {
    const password = await createAdmin(createPostgresAccessStore(pool), username);
    // Shown here only: the database keeps the hash.
    console.log(`Password of "${username}", shown only once: ${password}`);
  } finally {
    await pool.end();
  }
}

run().catch((error: NodeJS.ErrnoException) => {
  // The reason is enough: a stack trace would hide it.
  console.error(error.message || error.code);
  process.exitCode = 1;
});
