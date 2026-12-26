import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, test as base, type Page } from '@playwright/test';
import { COMPOSE_PROJECT } from './environment';

interface Admin {
  username: string;
  password: string;
}

interface TestGuide {
  id: number;
  /** The first name, of this guide only: it is what the visitor chooses. */
  name: string;
  /** In Italian, as written inside a sentence. */
  language: string;
}

/**
 * Each test gets its own administrator: independent data, no password in the specs.
 * `guide` leads visits at 10:00 on `guideWeekday`, Thursday unless a spec says otherwise, and is
 * deactivated after the test; it speaks one language only.
 */
export const test = base.extend<{ admin: Admin; guide: TestGuide; guideWeekday: number }>({
  guideWeekday: [4, { option: true }],
  guide: async ({ admin, request, guideWeekday }, use, testInfo) => {
    // Desktop and mobile run at the same time, each with its own language: no other spec creates guides
    // in them. Nobody creates guides in Spanish.
    const language =
      testInfo.project.name === 'mobile' ? { code: 'fr', name: 'francese' } : { code: 'de', name: 'tedesco' };
    const session = await request.post('/api/session', { data: admin });
    // Passed by hand: the cookie is Secure and the test stack is served over http.
    const headers = { Cookie: session.headers()['set-cookie'].split(';')[0] };
    const firstName = `Prova ${randomUUID().slice(0, 8)}`;
    const lastName = `E2E-${randomUUID()}`;
    const created = await request.post('/api/admin/guides', {
      headers,
      data: {
        firstName,
        lastName,
        phone: '',
        email: '',
        languages: [language.code],
        availability: [{ weekday: guideWeekday, start: '10:00' }],
        absences: [],
      },
    });
    expect(created.status()).toBe(201);
    const guides = await (await request.get('/api/admin/guides', { headers })).json();
    const { id } = guides.find((guide: { lastName: string }) => guide.lastName === lastName);
    await use({ id, name: firstName, language: language.name });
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

/** The format of the code of a booking. */
export const CODE = /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){2}$/;

/** Opens the administration area and logs in through the form. */
export async function signIn(page: Page, { username, password }: Admin) {
  await page.goto('/admin');
  await page.getByLabel('Nome utente').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Entra' }).click();
}

/**
 * The second day of next month that falls on the weekday (0 is Sunday): never a day of the special
 * closures of the initial calendar, and the administrator's specs only close Wednesdays.
 */
export function nextMonthDay(weekday: number) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const first = new Date(Date.UTC(year, month, 1));
  const date = new Date(Date.UTC(year, month, 1 + ((weekday - first.getUTCDay() + 7) % 7) + 7));
  const write = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('it-IT', { ...options, timeZone: 'UTC' }).format(date);
  return {
    month: new RegExp(`^${write({ month: 'long', year: 'numeric' })}$`, 'i'),
    /** As the calendar names its buttons. */
    name: write({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  };
}

/** Opens the visitors' page, in Italian, on the month given. */
export async function openCalendar(page: Page, month: RegExp, who = /^Visitatori/) {
  await page.goto('/');
  // The question the page opens with.
  await page.getByRole('radio', { name: who }).check();
  await page.getByRole('button', { name: 'Continua' }).click();
  // The calendar opens on this month or on the next one, depending on the day the test runs.
  const next = page.getByRole('button', { name: 'Mese successivo' });
  await expect(next).toBeVisible();
  if (!(await page.getByRole('heading', { name: month }).isVisible())) {
    await next.click();
  }
  await expect(page.getByRole('heading', { name: month })).toBeVisible();
}

export { expect } from '@playwright/test';
