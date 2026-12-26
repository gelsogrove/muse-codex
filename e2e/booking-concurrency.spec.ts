import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import { CODE, expect, test as base } from './fixtures';

interface OpenSlot {
  language: string;
  day: string;
  /** The identifiers of the guides created for the test. */
  guides: number[];
}

/** No other spec gives a guide this time in German or French. */
const START = '11:30';

/** What a visitor sees of the time of the test: its free guides, or undefined if it is not offered. */
async function guidesAt(request: APIRequestContext, { day }: OpenSlot): Promise<number[] | undefined> {
  const days: { day: string; slots: { start: string; guides: { id: number }[] }[] }[] = await (
    await request.get('/api/slots')
  ).json();
  const slot = days.find((entry) => entry.day === day)?.slots.find(({ start }) => start === START);
  return slot?.guides.map(({ id }) => id);
}

/** 'YYYY-MM', two months ahead: all its days can be booked. */
function monthInTwo(): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  return new Date(Date.UTC(year, month + 1)).toISOString().slice(0, 7);
}

function nextTo(day: string, offset: number): string {
  return new Date(Date.parse(day) + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * `openSlot` creates the guides of one visit that nobody else can book, and deactivates them after the
 * test. They are absent every other day, so tests running together do not share them, and each test
 * has a day of its own, since the limit of simultaneous visits saved by another spec counts them all.
 * The days are two months ahead, where the other specs of the visitors do not look, and never a
 * Wednesday, which a spec of the administrator closes. `visit` tells apart the tests of this file.
 */
const test = base.extend<{ openSlot: (guides: number, visit: number) => Promise<OpenSlot> }>({
  openSlot: async ({ admin, request }, use, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    const language = mobile ? 'fr' : 'de';
    const session = await request.post('/api/session', { data: admin });
    // Passed by hand: the cookie is Secure and the test stack is served over http.
    const headers = { Cookie: session.headers()['set-cookie'].split(';')[0] };
    const created: number[] = [];

    await use(async (guides, visit) => {
      const month: { day: string; slots: string[] }[] = await (
        await request.get(`/api/admin/calendar/days?month=${monthInTwo()}`, { headers })
      ).json();
      const open = month.filter(({ day, slots }) => new Date(day).getUTCDay() !== 3 && slots.includes(START));
      const { day } = open[((testInfo.repeatEachIndex * 3 + visit) * 2 + Number(mobile)) % open.length];

      for (let count = 0; count < guides; count += 1) {
        const lastName = `E2E-${randomUUID()}`;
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
              { from: '2000-01-01', to: nextTo(day, -1) },
              { from: nextTo(day, 1), to: '2100-01-01' },
            ],
          },
        });
        expect(response.status()).toBe(201);
        const all = await (await request.get('/api/admin/guides', { headers })).json();
        created.push(all.find((guide: { lastName: string }) => guide.lastName === lastName).id);
      }
      return { language, day, guides: [...created] };
    });

    for (const id of created) {
      await request.put(`/api/admin/guides/${id}/active`, { headers, data: { active: false } });
    }
  },
});

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

/**
 * Four reduced tickets: the specs of the administrator change the full ticket and the group limits only.
 * With the identifier of a guide the visit is with that guide, without one there are the tickets only.
 */
async function bookingOf(request: APIRequestContext, { language, day }: OpenSlot, guideId?: number) {
  const { tariffs } = await (await request.get('/api/tariffs')).json();
  const { ticketPrice, guideFee } = tariffs.find(({ tariff }: { tariff: string }) => tariff === 'reduced');
  return () => ({
    requestId: randomUUID(),
    day,
    start: START,
    ...(guideId !== undefined && { guideId, language }),
    participants: { reduced: 4 },
    contact: { name: 'Visitatore di prova', email: 'prova@example.com', phone: '000 0000000' },
    total: 4 * (guideId === undefined ? ticketPrice : ticketPrice + guideFee),
  });
}

async function book(request: APIRequestContext, data: object) {
  const response = await request.post('/api/bookings', { data });
  return { status: response.status(), body: await response.json() };
}

test('ten visitors confirming the same guide together get one booking', async ({ request, openSlot }) => {
  const slot = await openSlot(1, 0);
  const booking = await bookingOf(request, slot, slot.guides[0]);
  expect(await guidesAt(request, slot)).toContain(slot.guides[0]);

  const answers = await Promise.all(Array.from({ length: 10 }, () => book(request, booking())));

  expect(answers.map(({ status }) => status).sort()).toEqual([201, ...Array(9).fill(409)]);
  const refused = answers.filter(({ status }) => status === 409);
  expect(refused.map(({ body }) => body)).toEqual(Array(9).fill({ code: 'GUIDE_NOT_AVAILABLE' }));
  // The time is still offered, without that guide.
  const free = await guidesAt(request, slot);
  expect(free).toBeDefined();
  expect(free).not.toContain(slot.guides[0]);
});

test('one request sent five times together books one visit and takes one guide', async ({ request, openSlot }) => {
  const slot = await openSlot(2, 1);
  const [first, second] = slot.guides;
  const booking = await bookingOf(request, slot, first);
  const sent = booking();

  const answers = await Promise.all(Array.from({ length: 5 }, () => book(request, sent)));

  const made = {
    day: slot.day,
    start: START,
    language: slot.language,
    participants: 4,
    total: sent.total,
    guideName: 'Prova',
    // All five have the code of the one booking.
    code: answers[0].body.code,
  };
  expect(made.code).toMatch(CODE);
  // One created it now: the other four find it already made.
  expect(answers.map(({ status }) => status).sort()).toEqual([200, 200, 200, 200, 201]);
  expect(answers.map(({ body }) => body)).toEqual(Array(5).fill(made));
  // The second guide is still free: one more group, and only one.
  expect(await guidesAt(request, slot)).not.toContain(first);
  expect(await guidesAt(request, slot)).toContain(second);
  const other = await bookingOf(request, slot, second);
  expect((await book(request, other())).status).toBe(201);
  expect((await book(request, other())).status).toBe(409);
  expect(await guidesAt(request, slot)).not.toContain(second);
});

test('two visits without a guide at the same time are both booked', async ({ request, openSlot }) => {
  const slot = await openSlot(1, 2);
  const booking = await bookingOf(request, slot);

  const answers = await Promise.all([book(request, booking()), book(request, booking())]);

  expect(answers.map(({ status }) => status)).toEqual([201, 201]);
  expect(answers.map(({ body }) => body)).toEqual(
    Array(2).fill(expect.objectContaining({ language: null, guideName: null, total: booking().total })),
  );
  const [code, otherCode] = answers.map(({ body }) => body.code);
  expect(code).toMatch(CODE);
  expect(otherCode).toMatch(CODE);
  expect(otherCode).not.toBe(code);
  // Nobody has taken the guide.
  expect(await guidesAt(request, slot)).toContain(slot.guides[0]);
});
