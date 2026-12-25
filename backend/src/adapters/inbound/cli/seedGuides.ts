/**
 * Adds the sample guides, for development only. It can run again: it skips the ones already there.
 *   node dist/backend/adapters/inbound/cli/seedGuides.js
 */
import { createPostgresGuideStore } from '../../outbound/postgres/postgresGuideStore';
import { createPool } from '../../outbound/postgres/postgresPing';
import { missingFrom } from './sampleGuides';

async function run(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set: see README.md');
  }

  const pool = createPool(databaseUrl);
  try {
    const store = createPostgresGuideStore(pool);
    const missing = missingFrom(await store.findAll());
    for (const guide of missing) {
      await store.create(guide);
    }
    console.log(`Sample guides added: ${missing.length}`);
  } finally {
    await pool.end();
  }
}

run().catch((error: NodeJS.ErrnoException) => {
  // The reason is enough: a stack trace would hide it.
  console.error(error.message || error.code);
  process.exitCode = 1;
});
