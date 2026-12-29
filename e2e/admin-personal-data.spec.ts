import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { COMPOSE_PROJECT } from './environment';
import { bookForEntrance, expect, moveToDay, reducedPrice, signIn, test } from './fixtures';

// A trace would keep the password, the session cookie and the contacts of the test bookings.
test.use({ trace: 'off' });

/** The day, at the museum, so many days ago. No other spec has bookings in the past, except today. */
function daysAgo(days: number): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  return new Date(Date.parse(today) - days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * The server erases when it starts and then every hour: a second copy of it starts in the container of the API,
 * on a port of its own, without waiting for it. It is stopped by closing its input, and in any case after half a
 * minute. Returns the function that stops it and waits until it has ended.
 */
function startSecondServer(port: number): () => Promise<void> {
  const script = 'timeout 30 node dist/backend/server.js & read -r _; kill $!; wait';
  const copy = spawn('docker', [
    ...['compose', '-p', COMPOSE_PROJECT, 'exec', '-T', '-e', `PORT=${port}`, 'api'],
    ...['sh', '-c', script],
  ]);
  // Its log goes with the output of the test, to tell why nothing has been erased.
  copy.stdout.on('data', (chunk) => process.stdout.write(chunk));
  copy.stderr.on('data', (chunk) => process.stderr.write(chunk));
  const ended = new Promise<void>((resolve) => copy.on('close', () => resolve()));
  return () => {
    copy.stdin.end();
    return ended;
  };
}

/** The list of one day, from the menu already open. */
async function showDay(page: Page, day: string) {
  await page.getByLabel('Giorno', { exact: true }).fill(day);
  const title = new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(day));
  await expect(page.getByRole('status')).toContainText(new RegExp(title, 'i'));
}

test('the contacts of a visit of more than 12 months ago are erased, the statistics stay as they were', async ({
  page,
  request,
  admin,
}, testInfo) => {
  // About 13 and 11 months ago, different for every repetition.
  const oldDay = daysAgo(400 + testInfo.repeatEachIndex);
  const recentDay = daysAgo(335 - testInfo.repeatEachIndex);
  // The application does not book a past day: booked next month, then moved.
  const email = `e2e-${randomUUID()}@example.com`;
  const old = await bookForEntrance(request, admin, email);
  const cancelled = await bookForEntrance(request, admin, email);
  const recent = await bookForEntrance(request, admin, email);
  const { headers } = recent;
  const cancellation = await request.put(`/api/admin/bookings/${cancelled.id}/status`, {
    headers,
    data: { status: 'cancelled' },
  });
  expect(cancellation.status()).toBe(204);
  moveToDay(old.id, oldDay);
  moveToDay(cancelled.id, oldDay);
  moveToDay(recent.id, recentDay);

  const statistics = async () => {
    const response = await request.get(`/api/admin/statistics?from=${oldDay}&to=${oldDay}`, { headers });
    expect(response.status()).toBe(200);
    return response.json();
  };
  const before = await statistics();
  // The confirmed booking of two: the cancelled one does not count.
  expect(before).toMatchObject({ visitors: 2, bookings: 1, revenue: 2 * (await reducedPrice(request)) });

  const contactOf = async ({ id }: { id: number }) => {
    const response = await request.get(`/api/admin/bookings/${id}`, { headers });
    expect(response.status()).toBe(200);
    return (await response.json()).contact;
  };
  const stopSecondServer = startSecondServer(4000 + testInfo.repeatEachIndex);
  try {
    await expect.poll(async () => (await contactOf(old)).name, { timeout: 15_000 }).toBe('');
  } finally {
    await stopSecondServer();
  }
  const erased = { name: '', email: '', phone: '' };
  expect(await contactOf(old)).toEqual(erased);
  expect(await contactOf(cancelled)).toEqual(erased);
  expect(await contactOf(recent)).toEqual({ name: recent.contactName, email, phone: '+39 000 0000000' });

  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Prenotazioni' }).click();
  await showDay(page, oldDay);
  const open = page.getByRole('button', { name: 'Apri la prenotazione con i dati eliminati delle 10:00' });
  await expect(page.getByRole('row').filter({ has: open }).getByRole('rowheader')).toHaveText('Dati eliminati');
  const openCancelled = page.getByRole('button', {
    name: 'Apri la prenotazione cancellata con i dati eliminati delle 10:00',
  });
  await expect(page.getByRole('row').filter({ has: openCancelled }).getByRole('rowheader')).toHaveText(
    'Dati eliminati Cancellata',
  );

  await open.click();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Prenotazione');
  const referent = page.getByRole('region', { name: 'Referente' });
  await expect(referent.getByRole('term')).toHaveText(['Dati']);
  await expect(referent.getByRole('definition')).toHaveText(['Eliminati 12 mesi dopo la visita']);
  await page.getByRole('button', { name: 'Torna all’elenco' }).click();

  await showDay(page, recentDay);
  await expect(page.getByRole('rowheader')).toHaveText(recent.contactName);

  expect(await statistics()).toEqual(before);
});
