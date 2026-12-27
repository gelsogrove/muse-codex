import { defineConfig, devices } from '@playwright/test';
import { COMPOSE_PROJECT, PORTS } from './e2e/environment';

const baseURL = `http://127.0.0.1:${PORTS.WEB_HOST_PORT}`;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Starts a separate stack, never the development one: always built from the current code.
  webServer: {
    command: `docker compose -p ${COMPOSE_PROJECT} up --build`,
    env: PORTS,
    // Ready only when the whole chain answers, not just the web server.
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    // Lets Docker Compose stop its containers at the end.
    gracefulShutdown: { signal: 'SIGTERM', timeout: 30_000 },
    timeout: 300_000,
  },
  projects: [
    // Runs first: see e2e/warm-up.setup.ts.
    { name: 'warm-up', testMatch: /warm-up\.setup\.ts$/ },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      // It sets the width of a narrow phone: once, on the mobile project, is enough.
      testIgnore: /narrow-screen\.spec\.ts$/,
      dependencies: ['warm-up'],
    },
    // The administration area on a phone is outside the first version.
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      testIgnore: /admin-[^/\\]*\.spec\.ts$/,
      dependencies: ['warm-up'],
    },
  ],
});
