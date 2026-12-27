import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page, TestInfo } from '@playwright/test';
import { CAPACITY_START, capacityDay, expect, openCalendar, reducedPrice, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off', locale: 'it-IT' });

// Both tests stay right with any capacity from 49 to 63, which the spec of the prices may save meanwhile:
// after 48 people a group of 16, the largest, no longer fits, and three groups of 16 fit, never four.

/** Desktop and mobile run together, and each test has a day of its own. */
const indexOf = (testInfo: TestInfo, test: number) =>
  testInfo.repeatEachIndex * 5 + test * 2 + Number(testInfo.project.name === 'mobile');

/** Sixteen reduced tickets without a guide. */
async function groupOf16(request: APIRequestContext, day: string) {
  const ticketPrice = await reducedPrice(request);
  return async () => {
    const response = await request.post('/api/bookings', {
      data: {
        requestId: randomUUID(),
        day,
        start: CAPACITY_START,
        participants: { reduced: 16 },
        contact: { name: 'Visitatore di prova', email: 'prova@example.com', phone: '000 0000000' },
        total: 16 * ticketPrice,
      },
    });
    return { status: response.status(), body: await response.json() };
  };
}

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const reduced = (page: Page) => page.getByRole('textbox', { name: 'Ridotto', exact: true });

test('a group larger than the seats left is told, changes time and books without typing again', async ({
  page,
  request,
  admin,
}, testInfo) => {
  const day = await capacityDay(request, admin, indexOf(testInfo, 0));
  const book = await groupOf16(request, day.day);
  for (let group = 0; group < 3; group += 1) {
    expect((await book()).status).toBe(201);
  }

  await openCalendar(page, day.month);
  await press(page, day.name);
  await page.getByRole('button', { name: new RegExp(`^${CAPACITY_START}\\s*Rest(a|ano) \\d+ post[oi]$`) }).click();
  await press(page, 'Continua');
  await expect(title(page, 'Chi partecipa?')).toBeFocused();
  await press(page, 'Altre tariffe');
  await reduced(page).fill('16');

  const warning = page.getByText(
    /Rest(a|ano) \d+ post[oi]\. Riduca il gruppo, oppure torni indietro e scelga un altro orario\./,
  );
  await expect(warning).toBeVisible();
  await press(page, 'Continua');
  await expect(title(page, 'Chi partecipa?')).toBeVisible();

  await press(page, 'Indietro');
  await press(page, '15:00');
  await press(page, 'Continua');
  await expect(reduced(page)).toHaveValue('16');
  await expect(warning).toHaveCount(0);
  await press(page, 'Continua');
  await expect(title(page, 'I suoi dati')).toBeFocused();
  await page.getByLabel('Nome e cognome').fill('Referente Fittizio');
  await page.getByLabel('Email').fill('visitatore@example.com');
  await page.getByLabel('Telefono').fill('+39 000 0000000');
  await press(page, 'Paga e conferma');

  await expect(title(page, 'Prenotazione confermata')).toBeVisible();
  await expect(page.getByRole('main')).toContainText(/Totale pagato\s*80\s€/);
});

test('ten groups booking the same time together do not exceed its capacity', async ({ request, admin }, testInfo) => {
  const { day } = await capacityDay(request, admin, indexOf(testInfo, 1));
  const book = await groupOf16(request, day);

  const answers = await Promise.all(Array.from({ length: 10 }, book));

  expect(answers.map(({ status }) => status).sort()).toEqual([...Array(3).fill(201), ...Array(7).fill(409)]);
  const refused = answers.filter(({ status }) => status === 409);
  expect(refused.map(({ body }) => body)).toEqual(Array(7).fill({ code: 'NOT_ENOUGH_SEATS' }));
  // The time is still offered, to smaller groups: the seats left are said.
  const days: { day: string; slots: { start: string; seatsLeft?: number }[] }[] = await (
    await request.get('/api/slots')
  ).json();
  const slot = days.find((entry) => entry.day === day)?.slots.find(({ start }) => start === CAPACITY_START);
  expect(slot?.seatsLeft).toBeGreaterThan(0);
  expect(slot?.seatsLeft).toBeLessThan(16);
});
