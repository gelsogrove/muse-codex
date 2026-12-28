import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import { adminHeaders, expect, reducedPrice, signIn, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

const START = '11:30';
const MONTHS_AHEAD = 6;

type Headers = Record<string, string>;

function format(day: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('it-IT', { ...options, timeZone: 'UTC' }).format(new Date(day));
}

/**
 * A day six months ahead with a visit at 11:30: no other spec books that far. A different one for every
 * `index`, and never a Wednesday, which a spec of the administrator closes.
 */
async function farDay(request: APIRequestContext, headers: Headers, index: number) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const inSixMonths = new Date(Date.UTC(year, month - 1 + MONTHS_AHEAD)).toISOString().slice(0, 7);
  const days: { day: string; slots: string[] }[] = await (
    await request.get(`/api/admin/calendar/days?month=${inSixMonths}`, { headers })
  ).json();
  const open = days.filter(({ day, slots }) => new Date(day).getUTCDay() !== 3 && slots.includes(START));
  const { day } = open[index % open.length];
  return {
    day,
    name: format(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    monthTitle: format(day, { month: 'long', year: 'numeric' }),
  };
}

/** A booking without a guide, made by the administrator. */
async function bookingOf(request: APIRequestContext, headers: Headers, day: string) {
  return {
    headers,
    data: {
      requestId: randomUUID(),
      day,
      start: START,
      participants: { reduced: 1 },
      contact: { name: `Referente ${randomUUID()}`, email: '', phone: '+39 000 0000000' },
      total: await reducedPrice(request),
      // Another spec may have saved a higher minimum.
      confirmed: true,
    },
  };
}

async function book(request: APIRequestContext, headers: Headers, day: string): Promise<number> {
  const response = await request.post('/api/admin/bookings', await bookingOf(request, headers, day));
  expect(response.status()).toBe(201);
  return (await response.json()).id;
}

async function cancel(request: APIRequestContext, headers: Headers, id: number) {
  const response = await request.put(`/api/admin/bookings/${id}/status`, { headers, data: { status: 'cancelled' } });
  expect(response.status()).toBe(204);
}

/** Moves the calendar to the month of the day and returns its button. */
async function showDay(page: Page, { monthTitle, name }: { monthTitle: string; name: string }) {
  for (let step = 0; step < MONTHS_AHEAD; step += 1) {
    await page.getByRole('button', { name: 'Mese successivo' }).click();
  }
  await expect(page.getByRole('heading', { name: new RegExp(`^${monthTitle}$`, 'i') })).toBeVisible();
  return page.getByRole('button', { name: new RegExp(`^${name}, (aperto|chiuso)$`) });
}

test('a day with a booking is closed only after the booking is cancelled', async ({ page, request, admin }, testInfo) => {
  const headers = await adminHeaders(request, admin);
  const target = await farDay(request, headers, testInfo.repeatEachIndex * 3);
  const id = await book(request, headers, target.day);
  await signIn(page, admin);
  const day = await showDay(page, target);

  await day.click();

  const sentence = `${target.name.charAt(0).toUpperCase()}${target.name.slice(1)}`;
  await expect(
    page.getByText(`${sentence} non è stato chiuso: ha prenotazioni. Prima spostale o cancellale in «Prenotazioni».`),
  ).toBeVisible();
  await expect(day).toHaveAccessibleName(`${target.name}, aperto`);

  await cancel(request, headers, id);
  await day.click();
  await expect(day).toHaveAccessibleName(`${target.name}, chiuso`);
  // Opened again for the next run of this test.
  await day.click();
  await expect(day).toHaveAccessibleName(`${target.name}, aperto`);
});

test('a special closure on a booked day is refused and not saved', async ({ page, request, admin }, testInfo) => {
  const headers = await adminHeaders(request, admin);
  const target = await farDay(request, headers, testInfo.repeatEachIndex * 3 + 1);
  const id = await book(request, headers, target.day);
  const [, month, dayOfMonth] = target.day.split('-');
  await signIn(page, admin);
  const day = await showDay(page, target);

  await page.getByRole('button', { name: '+ Aggiungi data' }).click();
  const form = page.getByRole('group', { name: 'Nuova chiusura' });
  await form.getByLabel('Mese').selectOption(month);
  await form.getByLabel('Giorno').selectOption(dayOfMonth);
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click();

  await expect(
    page.getByText(
      `Non è stato salvato niente. Resterebbero fuori le prenotazioni di questi giorni: ${target.name}. ` +
        'Prima spostale o cancellale in «Prenotazioni».',
    ),
  ).toBeVisible();
  await expect(day).toHaveAccessibleName(`${target.name}, aperto`);
  const settings = await (await request.get('/api/admin/calendar', { headers })).json();
  expect(settings.specialClosures).not.toContain(`${month}-${dayOfMonth}`);

  await cancel(request, headers, id);
});

test('a booking and the closing of its day sent together do not both go through', async ({ request, admin }, testInfo) => {
  const headers = await adminHeaders(request, admin);
  const { day } = await farDay(request, headers, testInfo.repeatEachIndex * 3 + 2);
  const booking = await bookingOf(request, headers, day);

  const [booked, closed] = await Promise.all([
    request.post('/api/admin/bookings', booking),
    request.put(`/api/admin/calendar/days/${day}`, { headers, data: { open: false } }),
  ]);

  // Whichever comes first, the other is refused.
  expect([
    [201, 409],
    [409, 204],
  ]).toContainEqual([booked.status(), closed.status()]);
  // The day is left as it was found.
  if (booked.status() === 201) {
    await cancel(request, headers, (await booked.json()).id);
  } else {
    await request.put(`/api/admin/calendar/days/${day}`, { headers, data: { open: true } });
  }
});
