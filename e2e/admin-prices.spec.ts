import type { Page } from '@playwright/test';
import { expect, signIn, test } from './fixtures';

// Prices and limits are one configuration for the whole application: only this file changes them,
// and its tests run one after the other.

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const full = (page: Page) => field(page, 'Intero in euro');
const min = (page: Page) => field(page, 'Partecipanti minimi per gruppo');
const max = (page: Page) => field(page, 'Partecipanti massimi per gruppo');
const visits = (page: Page) => field(page, 'Visite contemporanee al massimo');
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
