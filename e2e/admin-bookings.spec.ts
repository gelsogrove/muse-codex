import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { APIRequestContext, Page } from '@playwright/test';
import { PORTS } from './environment';
import { CODE, emailsTo, expect, nextMonthDay, readEmail, signIn, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
// The guide leads on Tuesday: no other spec books guided visits then, and the limit of simultaneous
// visits saved by another spec counts them all.
test.use({ trace: 'off', guideWeekday: 2 });

const START = '10:00';

const todayAtMuseum = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());

/** The day, written as the administrator reads it, whatever its capital letter. */
const written = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('it-IT', { ...options, timeZone: 'UTC' }).format(new Date(day));

const euros = (cents: number) => new RegExp(`^${String(cents / 100).replace('.', ',')}\\s€$`);

/**
 * Books through the API, as a visitor: three reduced tickets and one free one for a disability, with the
 * guide. The specs of the administrator change the price of the full ticket only.
 */
async function bookVisit(request: APIRequestContext, guideId: number) {
  const { tariffs } = await (await request.get('/api/tariffs')).json();
  const priceOf = (name: string) =>
    tariffs.find(({ tariff }: { tariff: string }) => tariff === name) as { ticketPrice: number; guideFee: number };
  const { ticketPrice, guideFee } = priceOf('reduced');
  const booking = {
    requestId: randomUUID(),
    day: nextMonthDay(2).day,
    start: START,
    guideId,
    // The language of the guide of the fixture on desktop, where the administrator's specs run.
    language: 'de',
    participants: { reduced: 3, disability: 1 },
    contact: { name: `Referente ${randomUUID()}`, email: 'referente@example.com', phone: '+39 000 0000000' },
    total: 3 * ticketPrice + 4 * guideFee,
  };
  const response = await request.post('/api/bookings', { data: booking });
  expect(response.status()).toBe(201);
  const { code } = (await response.json()) as { code: string };
  return { ...booking, ticketPrice, guideFee, code };
}

test('the administrator finds a booking in its day, with its payment and its PDF', async ({
  page,
  request,
  admin,
  guide,
}) => {
  // Read before and after the booking: midnight may pass in between.
  const before = todayAtMuseum();
  const booking = await bookVisit(request, guide.id);
  const paidOn = [before, todayAtMuseum()].map((date) => written(date, { day: 'numeric', month: 'long', year: 'numeric' }));
  const { day, contact, code, total } = booking;

  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Prenotazioni' }).click();
  await page.getByLabel('Giorno', { exact: true }).fill(day);

  const row = page.getByRole('row').filter({ hasText: contact.name });
  await expect(row).toContainText(START);
  await expect(row).toContainText(`${guide.name} E2E-`);
  await expect(row.getByRole('cell', { name: euros(total) })).toBeVisible();
  // Only in the detail.
  await expect(page.getByRole('main')).not.toContainText(code);
  await expect(page.getByRole('main')).not.toContainText(contact.email);

  await page.getByRole('button', { name: 'Giorno successivo' }).click();
  const after = new Date(Date.parse(day) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  // The list of that day has arrived, not merely been asked for.
  await expect(page.getByRole('status').filter({ hasText: new RegExp(written(after, { dateStyle: 'full' }), 'i') })).toBeVisible();
  await expect(page.getByRole('button', { name: `Apri la prenotazione di ${contact.name} delle ${START}` })).toHaveCount(0);

  await page.getByRole('button', { name: 'Giorno precedente' }).click();
  await page.getByRole('button', { name: `Apri la prenotazione di ${contact.name} delle ${START}` }).click();
  await expect(page.getByRole('heading', { name: `Prenotazione di ${contact.name}` })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Referente' })).toContainText(contact.email);
  await expect(page.getByRole('region', { name: 'Visita' })).toContainText(code);

  // The items add up to the total: 3 reduced tickets, the free one, and the guide for the four of them.
  const payment = page.getByRole('region', { name: 'Pagamento' });
  const item = (name: RegExp) => payment.getByRole('row').filter({ hasText: name });
  const { ticketPrice, guideFee } = booking;
  await expect(item(/^Ridotto/).getByRole('cell', { name: euros(3 * ticketPrice) }).last()).toBeVisible();
  await expect(item(/disabilità/).getByRole('cell', { name: euros(0) }).last()).toBeVisible();
  await expect(item(/^Quota guida/).getByRole('cell', { name: euros(4 * guideFee) })).toBeVisible();
  await expect(item(/Totale, IVA inclusa/).getByRole('cell', { name: euros(total) })).toBeVisible();
  await expect(payment).toContainText(new RegExp(`Pagato il (${paidOn.join('|')})`));

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Scarica il PDF con il QR code' }).click(),
  ]);
  // With the number of the booking, unlike the file of the visitor.
  expect(download.suggestedFilename()).toMatch(new RegExp(`^museo-codex-${day}-\\d+\\.pdf$`));
  // One character for each byte, as the texts are written in the file.
  const pdf = await readFile(await download.path(), 'latin1');
  expect(pdf).toContain(`(${code}) Tj`);
  // Nothing of who books, no tariff, no total (\x80 is the euro sign), no last name of the guide.
  for (const absent of ['Referente', contact.email, '000 0000000', 'disabilit', 'Totale', '\x80', 'E2E-']) {
    expect(pdf).not.toContain(absent);
  }
});

test('the bookings are not given without signing in', async ({ page, request }) => {
  await page.goto('/admin/prenotazioni');
  await expect(page.getByRole('button', { name: 'Entra' })).toBeVisible();

  const list = await request.get(`/api/admin/bookings?day=${nextMonthDay(2).day}`);
  const detail = await request.get('/api/admin/bookings/1');

  expect([list.status(), detail.status()]).toEqual([401, 401]);
});

/**
 * Fills the form of a new booking without a guide, the choice it opens with, at a time of the next month.
 * Returns the name of the contact, of this run only.
 */
async function fillNewBooking(page: Page, people: { tariff: RegExp; count: number }, email: string) {
  const name = `Referente ${randomUUID()}`;
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Prenotazioni' }).click();
  await page.getByRole('button', { name: '+ Nuova prenotazione' }).click();
  await page.getByLabel('Giorno', { exact: true }).fill(nextMonthDay(2).day);
  await page.getByLabel('Orario').selectOption(START);
  await page.getByLabel('Nome e cognome, o nome della scuola').fill(name);
  await page.getByLabel('Telefono').fill('+39 000 0000000');
  await page.getByLabel('Email (facoltativa)').fill(email);
  await page.getByLabel(people.tariff).fill(String(people.count));
  return name;
}

const save = (page: Page) => page.getByRole('button', { name: 'Salva prenotazione' });
const saved = (page: Page) => page.getByRole('status').filter({ hasText: 'Prenotazione salvata.' });
/** The code of the booking, as its detail shows it. */
const codeShown = (page: Page) => page.getByRole('region', { name: 'Visita' }).getByText(CODE);
const newAddress = () => `e2e-${randomUUID()}@example.com`;

test('the administrator books a school of 20 pupils after confirming, and the school gets the code by email', async ({
  page,
  request,
  admin,
}) => {
  const address = newAddress();
  await signIn(page, admin);
  const name = await fillNewBooking(page, { tariff: /^Scuole/, count: 20 }, address);

  await save(page).click();
  await expect(page.getByText(/Il gruppo è di 20 persone, fuori dai limiti impostati/)).toBeVisible();
  await page.getByRole('button', { name: 'Sì', exact: true }).click();

  await expect(saved(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: `Prenotazione di ${name}` })).toBeVisible();
  const code = await codeShown(page).innerText();
  const message = await readEmail(request, address);
  expect(message.Subject).toBe('Prenotazione confermata · Museo del Codex');
  expect(message.Text).toContain(code);
});

test('a booking without an email is saved and sends no message', async ({ page, request, admin }) => {
  await signIn(page, admin);
  await fillNewBooking(page, { tariff: /^Intero/, count: 2 }, '');
  await save(page).click();
  await expect(saved(page)).toBeVisible();
  const code = await codeShown(page).innerText();

  // A later booking has its email: one for this booking would have arrived by then.
  const address = newAddress();
  await fillNewBooking(page, { tariff: /^Intero/, count: 2 }, address);
  await save(page).click();
  await expect(saved(page)).toBeVisible();
  const laterCode = await codeShown(page).innerText();
  await expect.poll(async () => (await emailsTo(request, address)).length).toBe(1);

  // No address to search: every email has the code of its booking in the text.
  const emailsWith = async (text: string): Promise<unknown[]> => {
    const found = await request.get(`http://127.0.0.1:${PORTS.MAIL_HOST_PORT}/api/v1/search`, {
      params: { query: text },
    });
    return (await found.json()).messages;
  };
  // The search does find a code: finding none is not its own failure.
  expect(await emailsWith(laterCode)).toHaveLength(1);
  expect(await emailsWith(code)).toHaveLength(0);
});

test('a double click on «Salva prenotazione» makes one booking', async ({ page, admin }) => {
  await signIn(page, admin);
  const name = await fillNewBooking(page, { tariff: /^Intero/, count: 2 }, '');

  await save(page).dblclick();

  await expect(saved(page)).toBeVisible();
  // Back on the list of the day booked.
  await page.getByRole('button', { name: '‹ Torna all’elenco' }).click();
  await expect(page.getByRole('button', { name: `Apri la prenotazione di ${name} delle ${START}` })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1);
});
