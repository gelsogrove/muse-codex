import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { CAPACITY_START, capacityDay, expect, openCalendar, reducedPrice, signIn, test } from './fixtures';

// Prices and limits are one configuration for the whole application: only this file changes them,
// and its tests run one after the other.

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const full = (page: Page) => field(page, 'Intero in euro');
const min = (page: Page) => field(page, 'Partecipanti minimi per gruppo');
const max = (page: Page) => field(page, 'Partecipanti massimi per gruppo');
const visits = (page: Page) => field(page, 'Visite contemporanee al massimo');
const capacity = (page: Page) => field(page, 'Capienza di uno slot (persone)');
const save = (page: Page) => page.getByRole('button', { name: 'Salva' }).click();
const saved = (page: Page) => page.getByRole('status').filter({ hasText: 'Modifiche salvate.' });

test.beforeEach(async ({ page, admin }) => {
  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Prezzi e limiti' }).click();
  await expect(page.getByRole('heading', { name: 'Prezzi e limiti', exact: true })).toBeVisible();

  // A previous run may have left other values: every test starts from these.
  await full(page).fill('7');
  await min(page).fill('4');
  await max(page).fill('16');
  await visits(page).fill('');
  await save(page);
  await expect(saved(page)).toBeVisible();
});

test('a price with cents and a limit of simultaneous visits are found again after a reload', async ({ page }) => {
  await full(page).fill('7,5');
  await visits(page).fill('2');
  await save(page);

  await expect(saved(page)).toBeVisible();
  await expect(full(page)).toHaveValue('7,50');
  await page.reload();
  await expect(full(page)).toHaveValue('7,50');
  await expect(visits(page)).toHaveValue('2');

  // Nothing was changed since the reload: leaving must not ask anything.
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type());
    void dialog.accept();
  });
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Guide' }).click();
  await expect(page.getByRole('heading', { name: 'Guide', exact: true })).toBeVisible();
  expect(dialogs).toEqual([]);
});

test('a minimum higher than the maximum is refused and changes nothing', async ({ page }) => {
  await min(page).fill('10');
  await max(page).fill('8');
  await save(page);

  await expect(page.getByRole('alert')).toHaveText(
    'Non è stato salvato niente. Il minimo di partecipanti non può essere più alto del massimo.',
  );
  await expect(min(page)).toHaveValue('10');
  // Leaving now asks first, since what was typed is not saved.
  const question = page.waitForEvent('dialog').then(async (dialog) => {
    await dialog.accept();
    return dialog.type();
  });
  await page.reload();
  expect(await question).toBe('beforeunload');
  await expect(min(page)).toHaveValue('4');
  await expect(max(page)).toHaveValue('16');
});

test.describe('the capacity of a slot', () => {
  // The visitors' page is read in Italian.
  test.use({ locale: 'it-IT' });

  test('is found again after a reload, and a slot that reaches it disappears for the visitor', async ({
    page,
    request,
    admin,
  }, testInfo) => {
    // The specs of the capacity stay right with any value from 49 to 63: this one is not restored.
    await capacity(page).fill('60');
    await save(page);
    await expect(saved(page)).toBeVisible();
    await page.reload();
    await expect(capacity(page)).toHaveValue('60');

    // Indexes 0 to 3 are the days of slot-capacity.spec.ts.
    const day = await capacityDay(request, admin, testInfo.repeatEachIndex * 5 + 4);
    const ticketPrice = await reducedPrice(request);
    const response = await request.post('/api/admin/bookings', {
      headers: day.headers,
      data: {
        requestId: randomUUID(),
        day: day.day,
        start: CAPACITY_START,
        participants: { reduced: 60 },
        contact: { name: 'Gruppo di prova', email: '', phone: '000 0000000' },
        total: 60 * ticketPrice,
        // Above the maximum of a group.
        confirmed: true,
      },
    });
    expect(response.status()).toBe(201);

    await openCalendar(page, day.month);
    await page.getByRole('button', { name: day.name, exact: true }).click();
    await expect(page.getByRole('button', { name: '10:00', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: new RegExp(`^${CAPACITY_START}`) })).toHaveCount(0);
  });
});
