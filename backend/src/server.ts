import { createApp } from './adapters/inbound/http/app';
import { createPool, createPostgresPing } from './adapters/outbound/postgres/postgresPing';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set: see docs/setup.md');
}

const port = Number(process.env.PORT ?? 3000);
const app = createApp({ database: createPostgresPing(createPool(databaseUrl)) });

app.listen(port, (error) => {
  // Without this check a busy port would be reported as a successful start.
  if (error) {
    throw error;
  }
  console.log(`API listening on port ${port}`);
});
