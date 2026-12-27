import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import { adminHeaders, expect, signIn, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

const START = '10:00';

/**
 * The first day five months ahead with a visit at 10:00 on the weekday of the guide: no other spec books
 * that far, and the administrator has no limit of months.
 */
async function farDay(request: APIRequestContext, headers: Record<string, string>, weekday: number) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const inFiveMonths = new Date(Date.UTC(year, month + 4)).toISOString().slice(0, 7);
  const days: { day: string; slots: string[] }[] = await (
    await request.get(`/api/admin/calendar/days?month=${inFiveMonths}`, { headers })
  ).json();
  return days.find(({ day, slots }) => new Date(day).getUTCDay() === weekday && slots.includes(START))!.day;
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
