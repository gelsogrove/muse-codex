import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import { adminHeaders, CODE, expect, reducedPrice, signIn, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

const START = '10:00';

/**
 * The first day five months ahead with a visit at 10:00 on the weekday of the guide: no other spec books
 * that far, and the administrator has no limit of months. Each test books a day of its own, by `index`.
 */
async function farDay(request: APIRequestContext, headers: Record<string, string>, weekday: number, index = 0) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const inFiveMonths = new Date(Date.UTC(year, month + 4)).toISOString().slice(0, 7);
  const days: { day: string; slots: string[] }[] = await (
    await request.get(`/api/admin/calendar/days?month=${inFiveMonths}`, { headers })
  ).json();
  return days.filter(({ day, slots }) => new Date(day).getUTCDay() === weekday && slots.includes(START))[index].day;
}

/**
 * What the administrator can still book at 10:00: the free guides, and how many seats it has less than
 * another time of the same day, which nobody books. Both from one answer: another spec changes the capacity.
 */
async function slotAt10(request: APIRequestContext, headers: Record<string, string>, day: string) {
  const { slots }: { slots: { start: string; seatsLeft: number; guides: { id: number }[] }[] } = await (
    await request.get(`/api/admin/booking-options?day=${day}`, { headers })
  ).json();
  const slot = slots.find(({ start }) => start === START)!;
  const empty = slots.find(({ start }) => start !== START)!;
  return { guideIds: slot.guides.map(({ id }) => id), seatsTaken: empty.seatsLeft - slot.seatsLeft };
}

test('the administrator cancels a booking with a guide, whose guide and seats are free again', async ({
  page,
  request,
  admin,
  guide,
  guideWeekday,
}) => {
  const headers = await adminHeaders(request, admin);
  const day = await farDay(request, headers, guideWeekday);
  // Reduced tickets: another spec changes the price of the full one.
  const { tariffs } = await (await request.get('/api/tariffs')).json();
  const { ticketPrice, guideFee } = tariffs.find(({ tariff }: { tariff: string }) => tariff === 'reduced');
  const name = `Referente ${randomUUID()}`;
  const booked = await request.post('/api/admin/bookings', {
    headers,
    data: {
      requestId: randomUUID(),
      day,
      start: START,
      guideId: guide.id,
      // The language of the guide of the fixture on desktop, where the administrator's specs run.
      language: 'de',
      participants: { reduced: 3 },
      contact: { name, email: '', phone: '+39 000 0000000' },
      total: 3 * (ticketPrice + guideFee),
      // Another spec may have saved a higher minimum.
      confirmed: true,
    },
  });
  expect(booked.status()).toBe(201);
  const before = await slotAt10(request, headers, day);
  expect(before.guideIds).not.toContain(guide.id);
  expect(before.seatsTaken).toBe(3);

  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Prenotazioni' }).click();
  await page.getByLabel('Giorno', { exact: true }).fill(day);
  await page.getByRole('button', { name: `Apri la prenotazione di ${name} delle ${START}` }).click();
  await page.getByRole('button', { name: 'Cancella prenotazione' }).click();
  await expect(page.getByText(`Cancellare la prenotazione di ${name}? Non si può annullare.`)).toBeVisible();
  await page.getByRole('button', { name: 'Sì', exact: true }).click();
  await expect(
    page.getByText('Prenotazione cancellata. Avvisa tu il gruppo: non parte nessuna email.'),
  ).toBeVisible();

  await page.getByRole('button', { name: '‹ Torna all’elenco' }).click();
  await expect(
    page.getByRole('button', { name: `Apri la prenotazione cancellata di ${name} delle ${START}` }),
  ).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: name })).toContainText('Cancellata');

  const after = await slotAt10(request, headers, day);
  expect(after.guideIds).toContain(guide.id);
  expect(after.seatsTaken).toBe(0);
});

/** Another time of the days of these tests. */
const LATER = '11:30';

/** An amount in cents, as the pages write it. */
const money = (cents: number) => `${String(cents / 100).replace('.', ',')}\\s€`;

/** Books reduced tickets through the API, for a contact of this run only, and returns its number and name. */
async function bookReduced(
  request: APIRequestContext,
  headers: Record<string, string>,
  visit: { day: string; guideId?: number; language?: string; participants: { reduced: number }; total: number },
) {
  const name = `Referente ${randomUUID()}`;
  const response = await request.post('/api/admin/bookings', {
    headers,
    data: {
      requestId: randomUUID(),
      start: START,
      contact: { name, email: '', phone: '+39 000 0000000' },
      // Another spec may have saved other limits of a group.
      confirmed: true,
      ...visit,
    },
  });
  expect(response.status()).toBe(201);
  const { id } = (await response.json()) as { id: number };
  return { id, name };
}

/** Signs in and opens the detail of the booking from the list of its day. */
async function openBooking(page: Page, admin: Parameters<typeof signIn>[1], day: string, name: string) {
  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Prenotazioni' }).click();
  await page.getByLabel('Giorno', { exact: true }).fill(day);
  await page.getByRole('button', { name: `Apri la prenotazione di ${name} delle ${START}` }).click();
}

const edit = (page: Page) => page.getByRole('button', { name: 'Modifica', exact: true }).click();
const saveChanges = (page: Page) => page.getByRole('button', { name: 'Salva modifiche' }).click();
const reducedField = (page: Page) => page.getByLabel('Ridotto', { exact: true });
const changed = (page: Page) =>
  page
    .getByRole('status')
    .filter({ hasText: 'Modifiche salvate. Il QR code resta valido. Se serve, scarica il PDF aggiornato e dallo al gruppo.' });

test('the administrator changes time and people and removes the guide: the difference, and the same code', async ({
  page,
  request,
  admin,
  guide,
  guideWeekday,
}) => {
  const headers = await adminHeaders(request, admin);
  const day = await farDay(request, headers, guideWeekday, 1);
  const ticketPrice = await reducedPrice(request);
  const { tariffs } = await (await request.get('/api/tariffs')).json();
  const { guideFee } = tariffs.find(({ tariff }: { tariff: string }) => tariff === 'reduced');
  const previous = 3 * (ticketPrice + guideFee);
  const next = 5 * ticketPrice;
  const { name } = await bookReduced(request, headers, {
    day,
    guideId: guide.id,
    // The language of the guide of the fixture on desktop, where the administrator's specs run.
    language: 'de',
    participants: { reduced: 3 },
    total: previous,
  });

  await openBooking(page, admin, day, name);
  const visit = page.getByRole('region', { name: 'Visita' });
  const code = await visit.getByText(CODE).innerText();
  await edit(page);
  await expect(page.getByRole('heading', { name: 'Modifica prenotazione' })).toBeVisible();
  await page.getByLabel('Orario').selectOption(LATER);
  await page.getByLabel('Guida').selectOption({ label: 'Senza guida' });
  await reducedField(page).fill('5');

  const line = (start: string) => page.getByRole('paragraph').filter({ hasText: new RegExp(`^${start}`) });
  await expect(line('Totale precedente')).toHaveText(new RegExp(`^Totale precedente${money(previous)}$`));
  await expect(line('Nuovo totale')).toHaveText(new RegExp(`^Nuovo totale, IVA inclusa${money(next)}$`));
  // Without the guide the five tickets cost less than the three with it.
  await expect(line('Differenza')).toHaveText(new RegExp(`^Differenza−${money(previous - next)}$`));
  await saveChanges(page);

  await expect(changed(page)).toBeVisible();
  await expect(visit).toContainText(LATER);
  await expect(visit.getByText(CODE)).toHaveText(code);
  await expect(page.getByRole('region', { name: 'Pagamento' })).not.toContainText('Quota guida');
  const { slots }: { slots: { start: string; guides: { id: number }[] }[] } = await (
    await request.get(`/api/admin/booking-options?day=${day}`, { headers })
  ).json();
  expect(slots.find(({ start }) => start === START)!.guides.map(({ id }) => id)).toContain(guide.id);
});

test('a group of 40 grows to 45, and 64 are refused even with the confirmation', async ({
  page,
  request,
  admin,
  guideWeekday,
}) => {
  const headers = await adminHeaders(request, admin);
  const day = await farDay(request, headers, guideWeekday, 2);
  const ticketPrice = await reducedPrice(request);
  // Right with any capacity from 49 to 63, the values the other specs can leave.
  const { id, name } = await bookReduced(request, headers, {
    day,
    participants: { reduced: 40 },
    total: 40 * ticketPrice,
  });

  await openBooking(page, admin, day, name);
  await edit(page);
  await reducedField(page).fill('45');
  await saveChanges(page);
  await expect(page.getByText(/Il gruppo è di 45 persone, fuori dai limiti impostati/)).toBeVisible();
  await page.getByRole('button', { name: 'Sì', exact: true }).click();
  await expect(changed(page)).toBeVisible();

  await edit(page);
  await reducedField(page).fill('64');
  await saveChanges(page);
  await expect(page.getByText(/In questo orario non c’è posto per tutto il gruppo/)).toBeVisible();

  const refused = await request.put(`/api/admin/bookings/${id}`, {
    headers,
    data: {
      day,
      start: START,
      participants: { reduced: 64 },
      contact: { name, email: '', phone: '+39 000 0000000' },
      total: 64 * ticketPrice,
      confirmed: true,
    },
  });
  expect(refused.status()).toBe(409);
  expect(await refused.json()).toEqual({ code: 'NOT_ENOUGH_SEATS' });
  const booking = await (await request.get(`/api/admin/bookings/${id}`, { headers })).json();
  expect(booking.participants).toBe(45);
});
