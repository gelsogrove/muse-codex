import { isValidUsername } from '../../../domain/access';
import type { AccessStore, OperatorStore } from '../../../ports/accessStore';
import { createPostgresAccessStore } from '../../outbound/postgres/postgresAccessStore';
import { createPool } from '../../outbound/postgres/postgresPing';

type CreateUser = (store: AccessStore & OperatorStore, username: string) => Promise<string>;

async function run(command: string, create: CreateUser): Promise<void> {
  const username = process.argv[2];
  const databaseUrl = process.env.DATABASE_URL;
  if (!isValidUsername(username)) {
    throw new Error(`Usage: ${command} <username>, at most 100 characters`);
  }
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set: see README.md');
  }

  const pool = createPool(databaseUrl);
  try {
    const password = await create(createPostgresAccessStore(pool), username);
    // Shown here only: the database keeps the hash.
    console.log(`Password of "${username}", shown only once: ${password}`);
  } finally {
    await pool.end();
  }
}

/** The command line shared by the commands that create a user, or replace a password. */
export function createUser(command: string, create: CreateUser): void {
  run(command, create).catch((error: NodeJS.ErrnoException) => {
    // The reason is enough: a stack trace would hide it.
    console.error(error.message || error.code);
    process.exitCode = 1;
  });
}
