import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import { adminHeaders, expect, reducedPrice, signIn, test as base } from './fixtures';

/** The only time of the guides of these tests. */
const START = '11:30';
const MONTHS_AHEAD = 7;
/** The language of the guides: the administrator's specs run on desktop only. */
const LANGUAGE = 'de';

type Headers = Record<string, string>;

interface Visit {
  /** 'YYYY-MM-DD'. */
  day: string;
  /** As the pages write it. */
  name: string;
}

interface Guide {
  id: number;
  /** First and last name, of this guide only. */
  name: string;
}

interface Booking {
  id: number;
  contact: string;
}

function nextTo(day: string, offset: number): string {
  return new Date(Date.parse(day) + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * A day seven months ahead with a visit at 11:30: no other spec books that far. A different one for every
 * `index`, and never a Wednesday, which a spec of the administrator closes.
 */
async function farVisit(request: APIRequestContext, headers: Headers, index: number): Promise<Visit> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const inSevenMonths = new Date(Date.UTC(year, month - 1 + MONTHS_AHEAD)).toISOString().slice(0, 7);
  const days: { day: string; slots: string[] }[] = await (
    await request.get(`/api/admin/calendar/days?month=${inSevenMonths}`, { headers })
  ).json();
  const open = days.filter(({ day, slots }) => new Date(day).getUTCDay() !== 3 && slots.includes(START));
  const { day } = open[index % open.length];
  const name = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(day));
  return { day, name };
}

/** A guide free for that visit only: absent every other day, so no other test can count on them. */
async function createGuide(request: APIRequestContext, headers: Headers, { day }: Visit): Promise<Guide> {
  const lastName = `E2E-${randomUUID()}`;
  const response = await request.post('/api/admin/guides', {
    headers,
    data: {
      firstName: 'Prova',
      lastName,
      phone: '',
      email: '',
      languages: [LANGUAGE],
      availability: [{ weekday: new Date(day).getUTCDay(), start: START }],
      absences: [
        { from: '2000-01-01', to: nextTo(day, -1) },
        { from: nextTo(day, 1), to: '2100-01-01' },
      ],
    },
  });
  expect(response.status()).toBe(201);
  const all: { id: number; lastName: string }[] = await (await request.get('/api/admin/guides', { headers })).json();
  return { id: all.find((guide) => guide.lastName === lastName)!.id, name: `Prova ${lastName}` };
}

/** The request of a visit with that guide, made by the administrator for a fictitious contact. */
async function bookingRequest(request: APIRequestContext, headers: Headers, { day }: Visit, guide: Guide) {
  const { tariffs } = await (await request.get('/api/tariffs')).json();
  const { guideFee } = tariffs.find(({ tariff }: { tariff: string }) => tariff === 'reduced');
  return {
    headers,
    data: {
      requestId: randomUUID(),
      day,
      start: START,
      guideId: guide.id,
      language: LANGUAGE,
      participants: { reduced: 4 },
      contact: { name: `Referente ${randomUUID()}`, email: '', phone: '+39 000 0000000' },
      total: 4 * ((await reducedPrice(request)) + guideFee),
      // Another spec may have saved other limits of a group.
      confirmed: true,
    },
  };
}

async function book(request: APIRequestContext, headers: Headers, visit: Visit, guide: Guide): Promise<Booking> {
  const sent = await bookingRequest(request, headers, visit, guide);
  const response = await request.post('/api/admin/bookings', sent);
  expect(response.status()).toBe(201);
  return { id: (await response.json()).id, contact: sent.data.contact.name };
}

/** The guide of a booking and its code, the content of the QR code. */
async function bookingOf(request: APIRequestContext, headers: Headers, { id }: Booking) {
  const { guide, code }: { guide: { id: number }; code: string } = await (
    await request.get(`/api/admin/bookings/${id}`, { headers })
  ).json();
  return { guideId: guide.id, code };
}

async function isActive(request: APIRequestContext, headers: Headers, { id }: Guide): Promise<boolean> {
  const all: { id: number; active: boolean }[] = await (await request.get('/api/admin/guides', { headers })).json();
  return all.find((guide) => guide.id === id)!.active;
}

/** The move of the booking to that guide, as the server lists it. */
function move({ day }: Visit, { id, contact }: Booking, guide: Guide) {
  const [firstName, lastName] = guide.name.split(' ');
  return { bookingId: id, day, start: START, contactName: contact, guide: { id: guide.id, firstName, lastName } };
}

/** The same move as the administrator sends it back to confirm it. */
function seen({ day }: Visit, { id }: Booking, guide: Guide) {
  return { bookingId: id, day, start: START, guideId: guide.id };
}

async function openGuide(page: Page, admin: Parameters<typeof signIn>[1], { name }: Guide) {
  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Guide' }).click();
  await page.getByRole('button', { name: `Modifica ${name}` }).click();
}

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

const test = base.extend<{ headers: Headers }>({
  headers: async ({ admin, request }, use) => use(await adminHeaders(request, admin)),
});

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

test('a booked guide is deactivated only after the move of the visit is confirmed', async ({
  page,
  request,
  admin,
  headers,
}, testInfo) => {
  const visit = await farVisit(request, headers, testInfo.repeatEachIndex * 4);
  const guide = await createGuide(request, headers, visit);
  const other = await createGuide(request, headers, visit);
  const booking = await book(request, headers, visit, guide);
  const { code } = await bookingOf(request, headers, booking);
  const row = `${visit.name}, ${START} · ${booking.contact}: passa a ${other.name}`;
  await openGuide(page, admin, guide);
  const question = page.getByRole('dialog', {
    name: `Disattivare ${guide.name}? Queste visite passano a un’altra guida:`,
  });

  await press(page, 'Disattiva guida');
  await expect(question.getByRole('listitem')).toHaveText([row]);
  await press(page, 'No');

  await expect(question).toBeHidden();
  await expect(page.getByRole('button', { name: 'Disattiva guida' })).toBeVisible();
  expect(await isActive(request, headers, guide)).toBe(true);
  expect(await bookingOf(request, headers, booking)).toEqual({ guideId: guide.id, code });

  await press(page, 'Disattiva guida');
  await press(page, 'Sì');

  await expect(page.getByRole('status').filter({ hasText: 'Guida disattivata. Avvisa tu i gruppi.' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: booking.contact })).toHaveText(row);
  await expect(page.getByRole('button', { name: 'Riattiva guida' })).toBeVisible();
  expect(await isActive(request, headers, guide)).toBe(false);
  expect(await bookingOf(request, headers, booking)).toEqual({ guideId: other.id, code });
});

test('a booked guide without a replacement stays active', async ({ page, request, admin, headers }, testInfo) => {
  const visit = await farVisit(request, headers, testInfo.repeatEachIndex * 4 + 1);
  const guide = await createGuide(request, headers, visit);
  const booking = await book(request, headers, visit, guide);
  await openGuide(page, admin, guide);

  await press(page, 'Disattiva guida');

  await expect(page.getByRole('alert')).toHaveText(
    'La guida non è stata disattivata. In questi orari non c’è un’altra guida libera che parla la lingua della ' +
      `visita: ${visit.name} alle ${START}. Prima modifica o cancella queste prenotazioni in «Prenotazioni», ` +
      'oppure rendi disponibile un’altra guida.',
  );
  await expect(page.getByRole('button', { name: 'Disattiva guida' })).toBeVisible();
  expect(await isActive(request, headers, guide)).toBe(true);
  expect((await bookingOf(request, headers, booking)).guideId).toBe(guide.id);
});

test('a booking and the deactivation of its guide sent together do not both go through', async ({
  request,
  headers,
}, testInfo) => {
  const visit = await farVisit(request, headers, testInfo.repeatEachIndex * 4 + 2);
  const guide = await createGuide(request, headers, visit);
  const sent = await bookingRequest(request, headers, visit, guide);

  const [booked, deactivated] = await Promise.all([
    request.post('/api/admin/bookings', sent),
    request.put(`/api/admin/guides/${guide.id}/active`, { headers, data: { active: false } }),
  ]);

  // Whichever comes first, the other is refused: there is no other guide for the visit.
  expect([
    [201, 409],
    [409, 204],
  ]).toContainEqual([booked.status(), deactivated.status()]);
  if (booked.status() === 201) {
    expect(await deactivated.json()).toEqual({ code: 'NO_OTHER_GUIDE', slots: [{ day: visit.day, start: START }] });
  } else {
    expect(await booked.json()).toEqual({ code: 'GUIDE_NOT_AVAILABLE' });
  }
  expect(await isActive(request, headers, guide)).toBe(booked.status() === 201);
});

test('a confirmation of a list that has changed is answered with the new one', async ({ request, headers }, testInfo) => {
  const visit = await farVisit(request, headers, testInfo.repeatEachIndex * 4 + 3);
  const guide = await createGuide(request, headers, visit);
  const second = await createGuide(request, headers, visit);
  const third = await createGuide(request, headers, visit);
  const booking = await book(request, headers, visit, guide);
  const { code } = await bookingOf(request, headers, booking);
  const deactivate = ({ id }: Guide, reassignments?: object[]) =>
    request.put(`/api/admin/guides/${id}/active`, { headers, data: { active: false, reassignments } });

  const first = await deactivate(guide);
  expect(first.status()).toBe(409);
  expect(await first.json()).toEqual({
    code: 'REASSIGNMENTS_NOT_CONFIRMED',
    reassignments: [move(visit, booking, second)],
  });
  // Meanwhile the guide of the list stops.
  expect((await deactivate(second)).status()).toBe(204);

  const stale = await deactivate(guide, [seen(visit, booking, second)]);

  expect(stale.status()).toBe(409);
  expect(await stale.json()).toEqual({
    code: 'REASSIGNMENTS_NOT_CONFIRMED',
    reassignments: [move(visit, booking, third)],
  });
  expect(await isActive(request, headers, guide)).toBe(true);
  expect(await bookingOf(request, headers, booking)).toEqual({ guideId: guide.id, code });

  expect((await deactivate(guide, [seen(visit, booking, third)])).status()).toBe(204);
  expect(await bookingOf(request, headers, booking)).toEqual({ guideId: third.id, code });
});
