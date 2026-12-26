import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import { CODE, emailsTo, expect, readEmail, test } from './fixtures';

/** A visit without a guide, in German, with an address of its own: it takes nothing from the other tests. */
async function newBooking(request: APIRequestContext) {
  const days: { day: string; slots: { start: string }[] }[] = await (await request.get('/api/slots')).json();
  // Far from the days of the other specs, and never a Wednesday, which a spec of the administrator closes.
  // A day of the list can have no times: the museum is closed.
  const { day, slots } = days.filter((open) => open.slots.length > 0 && new Date(open.day).getUTCDay() !== 3).at(-1)!;
  const { tariffs } = await (await request.get('/api/tariffs')).json();
  // The reduced ticket: the specs of the administrator change the price of the full one only.
  const { ticketPrice } = tariffs.find(({ tariff }: { tariff: string }) => tariff === 'reduced');
  return {
    requestId: randomUUID(),
    day,
    start: slots[0].start,
    participants: { reduced: 2 },
    contact: { name: 'Referente Fittizio', email: `e2e-${randomUUID()}@example.com`, phone: '+39 000 0000000' },
    total: 2 * ticketPrice,
    pageLanguage: 'de',
  };
}

test('a booking sends one email with the PDF, also when the same request comes twice', async ({ request }) => {
  const booking = await newBooking(request);
  const address = booking.contact.email;

  const made = await request.post('/api/bookings', { data: booking });
  expect(made.status()).toBe(201);
  const { code } = await made.json();
  expect(code).toMatch(CODE);

  const message = await readEmail(request, address);
  expect(message.To.map(({ Address }) => Address)).toEqual([address]);
  expect(message.Subject).toBe('Buchung bestätigt · Museo del Codex');
  expect(message.Text).toContain(`Code: ${code}`);
  expect(message.Text).toContain('Der QR-Code ist im angehängten PDF');
  expect(message.Text).not.toMatch(/€|EUR|Referente|000 0000000/);

  expect(message.Attachments).toEqual([
    expect.objectContaining({ FileName: `museo-codex-${booking.day}.pdf`, ContentType: 'application/pdf' }),
  ]);
  // The file is not compressed, and the euro sign is the byte 0x80 of its fonts.
  const pdf = message.attachment.toString('latin1');
  expect(pdf).toMatch(/^%PDF-/);
  expect(pdf).toContain(`(${code}) Tj`);
  expect(pdf).not.toMatch(/\x80|Referente|000 0000000/);

  expect((await request.post('/api/bookings', { data: booking })).status()).toBe(200);
  // A later booking has its email: one for the repeated request would have arrived by then.
  const later = await newBooking(request);
  expect((await request.post('/api/bookings', { data: later })).status()).toBe(201);
  await expect.poll(async () => (await emailsTo(request, later.contact.email)).length).toBe(1);
  expect(await emailsTo(request, address)).toHaveLength(1);
});
