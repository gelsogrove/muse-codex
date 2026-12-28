import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import { money } from '../backend/src/shared/visitText';
import { adminHeaders, expect, signIn, test as base } from './fixtures';

/** The time of every visit of these tests. */
const START = '10:00';

/** How many times a booking is sent when the price changes under it. */
const MAX_ATTEMPTS = 5;

/** Two years: no other spec books that far, so the totals of a month are those of one test. */
const MONTHS_AHEAD = 24;

type Headers = Record<string, string>;

interface Month {
  first: string;
  last: string;
  /** As the table of the months writes it. */
  title: string;
  /** Days with a visit at 10:00, never a Wednesday, which a spec of the administrator closes. */
  days: string[];
}

interface Guide {
  id: number;
  /** First and last name, of this guide only. */
  name: string;
  language: 'it' | 'en';
  day: string;
}

interface Booking {
  id: number;
  total: number;
}

type Participants = Partial<Record<'full' | 'reduced' | 'school', number>>;

function write(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('it-IT', { ...options, timeZone: 'UTC' }).format(new Date(day));
}

/**
 * The `index`-th month of these tests. The month three ahead of today is skipped in every year: a spec of the
 * calendar closes one of its dates every year, which is refused when that date has a booking.
 */
async function farMonth(request: APIRequestContext, headers: Headers, index: number): Promise<Month> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const ahead = Array.from({ length: 2 * index + 2 }, (_, offset) => MONTHS_AHEAD + offset).filter(
    (offset) => offset % 12 !== 3,
  )[index];
  const first = new Date(Date.UTC(year, month - 1 + ahead)).toISOString().slice(0, 10);
  const last = new Date(Date.UTC(year, month + ahead, 0)).toISOString().slice(0, 10);
  const days: { day: string; slots: string[] }[] = await (
    await request.get(`/api/admin/calendar/days?month=${first.slice(0, 7)}`, { headers })
  ).json();
  const title = write(first, { month: 'long', year: 'numeric' });
  return {
    first,
    last,
    title: title.charAt(0).toUpperCase() + title.slice(1),
    days: days
      .filter(({ day, slots }) => new Date(day).getUTCDay() !== 3 && slots.includes(START))
      .map(({ day }) => day),
  };
}

/** A guide free for one visit only: absent every other day, so no other spec can count on them. */
async function createGuide(
  request: APIRequestContext,
  headers: Headers,
  day: string,
  language: Guide['language'],
): Promise<Guide> {
  const lastName = `E2E-${randomUUID()}`;
  const nextTo = (offset: number) => new Date(Date.parse(day) + offset * 86_400_000).toISOString().slice(0, 10);
  const response = await request.post('/api/admin/guides', {
    headers,
    data: {
      firstName: 'Prova',
      lastName,
      phone: '',
      email: '',
      languages: [language],
      availability: [{ weekday: new Date(day).getUTCDay(), start: START }],
      absences: [
        { from: '2000-01-01', to: nextTo(-1) },
        { from: nextTo(1), to: '2100-01-01' },
      ],
    },
  });
  expect(response.status()).toBe(201);
  const all: { id: number; lastName: string }[] = await (await request.get('/api/admin/guides', { headers })).json();
  return { id: all.find((guide) => guide.lastName === lastName)!.id, name: `Prova ${lastName}`, language, day };
}

/** The total the server expects, at the current prices or at those fixed for the booking being changed. */
async function totalOf(
  request: APIRequestContext,
  headers: Headers,
  { day, participants, guided, booking }: { day: string; participants: Participants; guided: boolean; booking?: number },
): Promise<number> {
  const leftOut = booking === undefined ? '' : `&booking=${booking}`;
  const { tariffs }: { tariffs: { tariff: string; ticketPrice: number; guideFee: number }[] } = await (
    await request.get(`/api/admin/booking-options?day=${day}${leftOut}`, { headers })
  ).json();
  return tariffs.reduce(
    (total, { tariff, ticketPrice, guideFee }) =>
      total + (participants[tariff as keyof Participants] ?? 0) * (ticketPrice + (guided ? guideFee : 0)),
    0,
  );
}

const contact = () => ({ name: `Referente ${randomUUID()}`, email: '', phone: '+39 000 0000000' });

/** A booking made by the administrator, with the total the server has saved. */
async function book(
  request: APIRequestContext,
  headers: Headers,
  { day, participants, guide }: { day: string; participants: Participants; guide?: Guide },
): Promise<Booking> {
  const requestId = randomUUID();
  let id = 0;
  // admin-prices.spec.ts changes the full price while the tests run: only a total worked out just before a
  // change is sent again, worked out anew.
  for (let attempt = 1; !id; attempt += 1) {
    const response = await request.post('/api/admin/bookings', {
      headers,
      data: {
        requestId,
        day,
        start: START,
        guideId: guide?.id,
        language: guide?.language,
        participants,
        contact: contact(),
        total: await totalOf(request, headers, { day, participants, guided: Boolean(guide) }),
        // Another spec may have saved other limits of a group.
        confirmed: true,
      },
    });
    const answer = await response.text();
    if (response.status() === 201) {
      ({ id } = JSON.parse(answer));
    } else {
      const priceChanged = response.status() === 409 && answer.includes('"TOTAL_CHANGED"');
      expect(
        priceChanged && attempt < MAX_ATTEMPTS,
        `booking refused at attempt ${attempt}: ${response.status()} ${answer}`,
      ).toBe(true);
    }
  }
  const { payment } = await (await request.get(`/api/admin/bookings/${id}`, { headers })).json();
  return { id, total: payment.total };
}

async function show(page: Page, { first, last }: Month) {
  await page.getByLabel('Dal', { exact: true }).fill(first);
  await page.getByLabel('Al', { exact: true }).fill(last);
  await page.getByRole('button', { name: 'Mostra' }).click();
  const long = (day: string) => write(day, { day: 'numeric', month: 'long', year: 'numeric' });
  await expect(page.getByText(`Dal ${long(first)} al ${long(last)}`)).toBeVisible();
}

/** The three figures: visitors, bookings and takings. */
async function expectFigures(page: Page, visitors: number, bookings: number, revenue: number) {
  await expect(page.getByRole('term')).toHaveText(['Visitatori', 'Prenotazioni', 'Incasso simulato']);
  await expect(page.getByRole('definition')).toHaveText([String(visitors), String(bookings), money('it', revenue)]);
}

/** The rows of a table, each with its name and its number. */
async function expectTable(page: Page, title: string, rows: [string, number][]) {
  const table = page.getByRole('table', { name: title });
  // The names of the columns are a row too.
  await expect(table.getByRole('row')).toHaveCount(rows.length + 1);
  for (const [name, value] of rows) {
    await expect(table.getByRole('row', { name: `${name} ${value}`, exact: true })).toBeVisible();
  }
}

const languages = (italian: number, english: number): [string, number][] => [
  ['Italiano', italian],
  ['Inglese', english],
  ['Spagnolo', 0],
  ['Francese', 0],
  ['Tedesco', 0],
];

const tariffs = (full: number, reduced: number, school: number): [string, number][] => [
  ['Intero', full],
  ['Ridotto', reduced],
  ['Ridotto ragazzi 7 - 17', 0],
  ['Scuole', school],
  ['Gratis', 0],
];

const test = base.extend<{ headers: Headers; statisticsPage: Page }>({
  headers: async ({ admin, request }, use) => use(await adminHeaders(request, admin)),
  /** The screen, reached from the menu. */
  statisticsPage: async ({ page, admin }, use) => {
    await signIn(page, admin);
    const link = page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Statistiche' });
    await link.click();
    await expect(page.getByRole('heading', { level: 2, name: 'Statistiche' })).toBeVisible();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await use(page);
  },
});

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

test('the administrator reads the totals of a month, and zeros for a month without bookings', async ({
  statisticsPage: page,
  request,
  headers,
}, testInfo) => {
  // Each test and repetition has its own two months: one with bookings and one without.
  const month = await farMonth(request, headers, testInfo.repeatEachIndex * 4);
  const empty = await farMonth(request, headers, testInfo.repeatEachIndex * 4 + 1);
  const [firstDay, secondDay] = month.days;
  const italian = await createGuide(request, headers, firstDay, 'it');
  const english = await createGuide(request, headers, secondDay, 'en');
  const family = await book(request, headers, { day: firstDay, guide: italian, participants: { full: 3, reduced: 1 } });
  const school = await book(request, headers, { day: secondDay, guide: english, participants: { school: 12 } });

  await show(page, month);

  await expectFigures(page, 16, 2, family.total + school.total);
  await expectTable(page, 'Visitatori per mese', [[month.title, 16]]);
  await expectTable(page, 'Lingua della visita', languages(1, 1));
  await expectTable(page, 'Persone per tariffa', tariffs(3, 1, 12));
  await expectTable(page, 'Visite per guida', [
    [italian.name, 1],
    [english.name, 1],
  ]);

  await show(page, empty);

  await expect(page.getByRole('status')).toHaveText('Nessuna prenotazione in questo periodo.');
  await expectFigures(page, 0, 0, 0);
  await expectTable(page, 'Visitatori per mese', [[empty.title, 0]]);
  await expect(page.getByText('Nessuna visita con la guida in questo periodo.')).toBeVisible();
});

test('a visit without guide counts but not by language or guide, a cancelled one not at all, a changed one as it is', async ({
  statisticsPage: page,
  request,
  headers,
}, testInfo) => {
  const month = await farMonth(request, headers, testInfo.repeatEachIndex * 4 + 2);
  const [firstDay, secondDay] = month.days;
  const guide = await createGuide(request, headers, firstDay, 'it');
  const guided = await book(request, headers, { day: firstDay, guide, participants: { reduced: 4 } });
  const unguided = await book(request, headers, { day: secondDay, participants: { reduced: 2 } });

  await show(page, month);

  await expectFigures(page, 6, 2, guided.total + unguided.total);
  await expectTable(page, 'Lingua della visita', languages(1, 0));
  await expectTable(page, 'Persone per tariffa', tariffs(0, 6, 0));
  await expectTable(page, 'Visite per guida', [[guide.name, 1]]);

  const cancelled = await book(request, headers, { day: secondDay, participants: { reduced: 7 } });
  const cancellation = await request.put(`/api/admin/bookings/${cancelled.id}/status`, {
    headers,
    data: { status: 'cancelled' },
  });
  expect(cancellation.status()).toBe(204);
  const participants = { reduced: 5 };
  const total = await totalOf(request, headers, { day: secondDay, participants, guided: false, booking: unguided.id });
  const change = await request.put(`/api/admin/bookings/${unguided.id}`, {
    headers,
    data: { day: secondDay, start: START, participants, contact: contact(), total, confirmed: true },
  });
  expect(change.status()).toBe(204);

  await show(page, month);

  await expectFigures(page, 9, 2, guided.total + total);
  await expectTable(page, 'Visitatori per mese', [[month.title, 9]]);
  await expectTable(page, 'Persone per tariffa', tariffs(0, 9, 0));
  await expectTable(page, 'Lingua della visita', languages(1, 0));
});
