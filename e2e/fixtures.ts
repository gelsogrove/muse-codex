import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { test as base, type Page } from '@playwright/test';
import { COMPOSE_PROJECT } from './environment';

interface Admin {
  username: string;
  password: string;
}

/** Each test gets its own administrator: independent data, no password in the specs. */
export const test = base.extend<{ admin: Admin }>({
  // Playwright requires the destructuring pattern, even with no fixture to read.
  // eslint-disable-next-line no-empty-pattern
  admin: async ({}, use) => {
    const username = `e2e-${randomUUID()}`;
    const output = execFileSync(
      'docker',
      ['compose', '-p', COMPOSE_PROJECT, 'exec', '-T', 'api', 'node', 'dist/backend/adapters/inbound/cli/createAdmin.js', username],
      { encoding: 'utf8' },
    );
    // The password is the last word the command prints.
    const password = output.trim().split(' ').at(-1)!;
    await use({ username, password });
  },
});

/** Opens the administration area and logs in through the form. */
export async function signIn(page: Page, { username, password }: Admin) {
  await page.goto('/admin');
  await page.getByLabel('Nome utente').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Entra' }).click();
}

export { expect } from '@playwright/test';
