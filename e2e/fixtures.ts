import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, test as base, type Page } from '@playwright/test';
import { COMPOSE_PROJECT } from './environment';

interface Admin {
  username: string;
  password: string;
}

/**
 * Each test gets its own administrator: independent data, no password in the specs.
 * `guide` leads visits on Thursdays at 10:00 and is deactivated after the test; its value is the name,
 * in Italian, of the only language it speaks.
 */
export const test = base.extend<{ admin: Admin; guide: string }>({
  guide: async ({ admin, request }, use, testInfo) => {
    // Desktop and mobile run at the same time, each with its own language: no other spec creates guides
    // in them. Nobody creates guides in Spanish.
    const language =
      testInfo.project.name === 'mobile' ? { code: 'fr', name: 'Francese' } : { code: 'de', name: 'Tedesco' };
    const session = await request.post('/api/session', { data: admin });
    // Passed by hand: the cookie is Secure and the test stack is served over http.
    const headers = { Cookie: session.headers()['set-cookie'].split(';')[0] };
    const lastName = `E2E-${randomUUID()}`;
    const created = await request.post('/api/admin/guides', {
      headers,
      data: {
        firstName: 'Prova',
        lastName,
        phone: '',
        email: '',
        languages: [language.code],
        availability: [{ weekday: 4, start: '10:00' }],
        absences: [],
      },
    });
    expect(created.status()).toBe(201);
    const guides = await (await request.get('/api/admin/guides', { headers })).json();
    const { id } = guides.find((guide: { lastName: string }) => guide.lastName === lastName);
    await use(language.name);
    await request.put(`/api/admin/guides/${id}/active`, { headers, data: { active: false } });
  },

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
