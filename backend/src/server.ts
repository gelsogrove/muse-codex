import { createApp } from './adapters/inbound/http/app';
import { migrateDatabase } from './adapters/outbound/postgres/migrate';
import { createPostgresAccessStore } from './adapters/outbound/postgres/postgresAccessStore';
import { createPostgresCalendarStore } from './adapters/outbound/postgres/postgresCalendarStore';
import { createPostgresGuideStore } from './adapters/outbound/postgres/postgresGuideStore';
import { createPool, createPostgresPing } from './adapters/outbound/postgres/postgresPing';
import { createPostgresPricesAndLimitsStore } from './adapters/outbound/postgres/postgresPricesAndLimitsStore';

/** A failed migration stops the process before it accepts any request. */
async function start(databaseUrl: string): Promise<void> {
  await migrateDatabase(databaseUrl);

  const port = Number(process.env.PORT ?? 3000);
  const pool = createPool(databaseUrl);
  const app = createApp({
    database: createPostgresPing(pool),
    accessStore: createPostgresAccessStore(pool),
    calendarStore: createPostgresCalendarStore(pool),
    guideStore: createPostgresGuideStore(pool),
    pricesAndLimitsStore: createPostgresPricesAndLimitsStore(pool),
  });

  app.listen(port, (error) => {
    // Without this check a busy port would be reported as a successful start.
    if (error) {
      throw error;
    }
    console.log(`API listening on port ${port}`);
  });
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set: see README.md');
}

void start(databaseUrl);
