import { createApp } from './adapters/inbound/http/app';
import { startContactErasure } from './adapters/inbound/timer/contactErasure';
import { migrateDatabase } from './adapters/outbound/postgres/migrate';
import { createPostgresAccessStore } from './adapters/outbound/postgres/postgresAccessStore';
import { createPostgresBookingReader } from './adapters/outbound/postgres/postgresBookingReader';
import { createPostgresBookingStore } from './adapters/outbound/postgres/postgresBookingStore';
import { createPostgresCalendarStore } from './adapters/outbound/postgres/postgresCalendarStore';
import { createPostgresContactEraser } from './adapters/outbound/postgres/postgresContactEraser';
import { createPostgresEntranceStore } from './adapters/outbound/postgres/postgresEntranceStore';
import { createPostgresGuideStore } from './adapters/outbound/postgres/postgresGuideStore';
import { createPool, createPostgresPing } from './adapters/outbound/postgres/postgresPing';
import { createPostgresPricesAndLimitsStore } from './adapters/outbound/postgres/postgresPricesAndLimitsStore';
import { createPostgresStatisticsReader } from './adapters/outbound/postgres/postgresStatisticsReader';
import { createPostgresTransaction } from './adapters/outbound/postgres/postgresTransaction';
import { createSmtpMailer } from './adapters/outbound/smtp/smtpMailer';

const BOOKING_CONNECTIONS = 3;

/** A failed migration stops the process before it accepts any request. */
async function start(databaseUrl: string): Promise<void> {
  // Before anything else: a mail service wrongly configured stops the process.
  const mailer = createSmtpMailer(process.env);
  await migrateDatabase(databaseUrl);

  const port = Number(process.env.PORT ?? 3000);
  const pool = createPool(databaseUrl);
  // Bookings wait for each other: their own few connections keep the rest of the API answering.
  const bookingPool = createPool(databaseUrl, BOOKING_CONNECTIONS);
  const app = createApp({
    database: createPostgresPing(pool),
    accessStore: createPostgresAccessStore(pool),
    calendarStore: createPostgresCalendarStore(pool),
    guideStore: createPostgresGuideStore(pool),
    pricesAndLimitsStore: createPostgresPricesAndLimitsStore(pool),
    bookingStore: createPostgresBookingStore(pool),
    bookingReader: createPostgresBookingReader(pool),
    inTransaction: createPostgresTransaction(bookingPool),
    entranceStore: createPostgresEntranceStore(pool),
    statisticsReader: createPostgresStatisticsReader(pool),
    mailer,
  });

  app.listen(port, (error) => {
    // Without this check a busy port would be reported as a successful start.
    if (error) {
      throw error;
    }
    console.log(`API listening on port ${port}`);
    // Personal data is kept for 12 months after the visit: nobody has to ask for it to go.
    startContactErasure(createPostgresContactEraser(pool));
  });
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set: see README.md');
}

void start(databaseUrl);
