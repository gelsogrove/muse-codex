import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { type APIRequestContext, expect, test as base, type Page } from '@playwright/test';
import it from '../backend/src/shared/it';
import { COMPOSE_PROJECT, PORTS } from './environment';

interface Credentials {
  username: string;
  password: string;
}

type Admin = Credentials;

/** Creates a user with the command of the server, which prints the password once. */
function createUser(command: 'createAdmin' | 'createOperator'): Credentials {
  const username = `e2e-${randomUUID()}`;
  const output = execFileSync(
    'docker',
    ['compose', '-p', COMPOSE_PROJECT, 'exec', '-T', 'api', 'node', `dist/backend/adapters/inbound/cli/${command}.js`, username],
    { encoding: 'utf8' },
  );
  // The password is the last word the command prints.
  return { username, password: output.trim().split(' ').at(-1)! };
}

interface TestGuide {
  id: number;
  /** The first name, of this guide only: it is what the visitor chooses. */
  name: string;
  /** In Italian, as written inside a sentence. */
  language: string;
}

/**
 * Each test gets its own administrator and operator: independent data, no password in the specs.
 * `guide` leads visits at 10:00 on `guideWeekday`, Thursday unless a spec says otherwise, speaks one
 * language only and is deactivated after the test; booked, it answers 409 and stays active.
 */
export const test = base.extend<{ admin: Admin; operator: Credentials; guide: TestGuide; guideWeekday: number }>({
  guideWeekday: [4, { option: true }],
  guide: async ({ admin, request, guideWeekday }, use, testInfo) => {
    // Desktop and mobile run at the same time, each with its own language: no other spec creates guides
    // in them. Nobody creates guides in Spanish.
    const language =
      testInfo.project.name === 'mobile' ? { code: 'fr', name: 'francese' } : { code: 'de', name: 'tedesco' };
    const headers = await adminHeaders(request, admin);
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
    await use(createUser('createAdmin'));
  },

  // eslint-disable-next-line no-empty-pattern
  operator: async ({}, use) => {
    await use(createUser('createOperator'));
  },
});

/** Logs the administrator in through the API: the headers of their requests. */
export async function adminHeaders(request: APIRequestContext, admin: Admin) {
  const session = await request.post('/api/session', { data: admin });
  // Passed by hand: the cookie is Secure and the test stack is served over http.
  return { Cookie: session.headers()['set-cookie'].split(';')[0] };
}

/** The price of a reduced ticket, in cents: the specs of the administrator change the full one only. */
export async function reducedPrice(request: APIRequestContext): Promise<number> {
  const { tariffs } = await (await request.get('/api/tariffs')).json();
  return tariffs.find(({ tariff }: { tariff: string }) => tariff === 'reduced').ticketPrice;
}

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
  return asInPages(new Date(Date.UTC(year, month, 1 + ((weekday - first.getUTCDay() + 7) % 7) + 7)));
}

/** A day as the specs need it: for the API and as the calendar writes it. */
function asInPages(date: Date) {
  const write = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('it-IT', { ...options, timeZone: 'UTC' }).format(date);
  return {
    month: new RegExp(`^${write({ month: 'long', year: 'numeric' })}$`, 'i'),
    /** 'YYYY-MM-DD'. */
    day: date.toISOString().slice(0, 10),
    /** As the calendar names its buttons. */
    name: write({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  };
}

/** The entry time of the tests of the capacity: next month no other spec books it. */
export const CAPACITY_START = '11:30';

/**
 * A day of next month with that time, a different one for every `index`, so that the tests of the capacity
 * do not take each other's seats. Read from the calendar, which does not change as the slots fill up; never
 * a Wednesday, which a spec of the administrator closes.
 */
export async function capacityDay(request: APIRequestContext, admin: Admin, index: number) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const nextMonth = new Date(Date.UTC(year, month)).toISOString().slice(0, 7);
  const headers = await adminHeaders(request, admin);
  const days: { day: string; slots: string[] }[] = await (
    await request.get(`/api/admin/calendar/days?month=${nextMonth}`, { headers })
  ).json();
  const open = days.filter(({ day, slots }) => new Date(day).getUTCDay() !== 3 && slots.includes(CAPACITY_START));
  return { ...asInPages(new Date(open[index % open.length].day)), headers };
}

/** Opens the visitors' page on the month given, in Italian unless the texts of another language are given. */
export async function openCalendar(page: Page, month: RegExp, who = /^Visitatori/, texts = it) {
  await page.goto('/');
  // The question the page opens with.
  await page.getByRole('radio', { name: who }).check();
  await page.getByRole('button', { name: texts['actions.continue'], exact: true }).click();
  // The calendar opens on this month or on the next one, depending on the day the test runs.
  const next = page.getByRole('button', { name: texts['calendar.nextMonth'] });
  await expect(next).toBeVisible();
  if (!(await page.getByRole('heading', { name: month }).isVisible())) {
    await next.click();
  }
  await expect(page.getByRole('heading', { name: month })).toBeVisible();
}

/** Mailpit, where the test stack delivers every email: no real one is sent. */
const MAIL_URL = `http://127.0.0.1:${PORTS.MAIL_HOST_PORT}/api/v1`;

interface Email {
  Subject: string;
  Text: string;
  To: { Address: string }[];
  Attachments: { PartID: string; FileName: string; ContentType: string }[];
}

export async function emailsTo(request: APIRequestContext, address: string): Promise<{ ID: string }[]> {
  const found = await request.get(`${MAIL_URL}/search`, { params: { query: `to:${address}` } });
  return (await found.json()).messages;
}

/**
 * Waits for the one email to the address, which the server sends without waiting before it answers,
 * and reads it with the file of its attachment.
 */
export async function readEmail(request: APIRequestContext, address: string) {
  await expect.poll(async () => (await emailsTo(request, address)).length).toBe(1);
  const [{ ID }] = await emailsTo(request, address);
  const message: Email = await (await request.get(`${MAIL_URL}/message/${ID}`)).json();
  const part = await request.get(`${MAIL_URL}/message/${ID}/part/${message.Attachments[0].PartID}`);
  return { ...message, attachment: await part.body() };
}

/** A booking of two without a guide, on a Tuesday of next month, made by the administrator. */
export async function bookForEntrance(request: APIRequestContext, admin: Admin, email = '') {
  const headers = await adminHeaders(request, admin);
  const { day, name: dayName } = nextMonthDay(2);
  const contactName = `Referente ${randomUUID()}`;
  const start = '10:00';
  const created = await request.post('/api/admin/bookings', {
    headers,
    data: {
      requestId: randomUUID(),
      day,
      start,
      participants: { reduced: 2 },
      contact: { name: contactName, email, phone: '+39 000 0000000' },
      total: 2 * (await reducedPrice(request)),
      // Another spec may have saved a higher minimum.
      confirmed: true,
    },
  });
  expect(created.status()).toBe(201);
  const { id } = (await created.json()) as { id: number };
  const { code } = (await (await request.get(`/api/admin/bookings/${id}`, { headers })).json()) as { code: string };
  return { id, code, contactName, dayName, start, headers };
}

/** Runs one statement in the database of the test stack and returns what it prints. */
function runSql(sql: string): string {
  return execFileSync(
    'docker',
    [
      ...['compose', '-p', COMPOSE_PROJECT, 'exec', '-T', 'db', 'sh', '-c'],
      'psql -qtA -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
    ],
    { input: sql, encoding: 'utf8' },
  ).trim();
}

/**
 * Moves a booking to this minute in the time of the museum, in the database of the test stack: the application does
 * not book a visit already begun. Returns its new time. A run across midnight may fail.
 */
export function moveToNow(id: number): string {
  const now = "now() AT TIME ZONE 'Europe/Rome'";
  return runSql(`UPDATE bookings SET day = (${now})::date, start_time = to_char(${now}, 'HH24:MI')
        WHERE id = ${id} RETURNING start_time;`);
}

/** Moves a booking to a past day ('YYYY-MM-DD') in the database of the test stack, at the same time. */
export function moveToDay(id: number, day: string): void {
  runSql(`UPDATE bookings SET day = '${day}' WHERE id = ${id};`);
}

export { expect } from '@playwright/test';
