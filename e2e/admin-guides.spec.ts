import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { expect, signIn, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

test.beforeEach(async ({ page, admin }) => {
  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Guide' }).click();
  await expect(listTitle(page)).toBeVisible();
});

const listTitle = (page: Page) => page.getByRole('heading', { name: 'Guide', exact: true });
const box = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true });
const editButton = (page: Page, lastName: string) => page.getByRole('button', { name: `Modifica Prova ${lastName}` });
const row = (page: Page, lastName: string) => page.getByRole('row').filter({ hasText: `Prova ${lastName}` });
const press = (page: Page, name: string) => page.getByRole('button', { name }).click();

/** Guides are never deleted: each test makes its own, told apart by the last name. */
const uniqueLastName = () => `E2E-${randomUUID()}`;

async function fillNewGuide(page: Page, lastName: string) {
  await press(page, '+ Nuova guida');
  await page.getByLabel('Nome', { exact: true }).fill('Prova');
  await page.getByLabel('Cognome').fill(lastName);
}

async function createGuide(page: Page, lastName: string) {
  await fillNewGuide(page, lastName);
  await box(page, 'Italiano').check();
  await press(page, 'Salva modifiche');
  await expect(page.getByRole('status').filter({ hasText: 'Guida creata.' })).toBeVisible();
}

test('a guide created from the menu, then changed, keeps its values after a reload', async ({ page }) => {
  const lastName = uniqueLastName();
  await fillNewGuide(page, lastName);
  await box(page, 'Italiano').check();
  await box(page, 'Inglese').check();
  await box(page, 'martedì 10:00').check();
  await box(page, 'domenica 16:00').check();
  await press(page, 'Salva modifiche');
  await expect(page.getByRole('status').filter({ hasText: 'Guida creata.' })).toBeVisible();

  await page.reload();
  await expect(row(page, lastName).getByText('attiva', { exact: true })).toBeVisible();
  await editButton(page, lastName).click();

  await expect(box(page, 'Italiano')).toBeChecked();
  await expect(box(page, 'Inglese')).toBeChecked();
  await expect(box(page, 'Francese')).not.toBeChecked();
  await expect(box(page, 'martedì 10:00')).toBeChecked();
  await expect(box(page, 'domenica 16:00')).toBeChecked();
  await expect(box(page, 'mercoledì 10:00')).not.toBeChecked();

  await box(page, 'Inglese').uncheck();
  await box(page, 'mercoledì 10:00').check();
  await press(page, '+ Aggiungi assenza');
  await page.getByLabel('Dal', { exact: true }).fill('2027-08-01');
  await page.getByLabel('Al', { exact: true }).fill('2027-08-14');
  await press(page, 'Salva modifiche');
  await expect(page.getByRole('status').filter({ hasText: 'Modifiche salvate.' })).toBeVisible();

  await page.reload();
  await editButton(page, lastName).click();

  await expect(box(page, 'Italiano')).toBeChecked();
  await expect(box(page, 'Inglese')).not.toBeChecked();
  await expect(box(page, 'martedì 10:00')).toBeChecked();
  await expect(box(page, 'mercoledì 10:00')).toBeChecked();
  await expect(page.getByLabel('Dal', { exact: true })).toHaveValue('2027-08-01');
  await expect(page.getByLabel('Al', { exact: true })).toHaveValue('2027-08-14');
});

test('a guide is deactivated and reactivated', async ({ page }) => {
  const lastName = uniqueLastName();
  await createGuide(page, lastName);
  await editButton(page, lastName).click();

  await press(page, 'Disattiva guida');
  await expect(page.getByRole('button', { name: 'Riattiva guida' })).toBeVisible();
  await page.reload();
  await expect(row(page, lastName)).toContainText('disattivata');

  await editButton(page, lastName).click();
  await press(page, 'Riattiva guida');
  await expect(page.getByRole('button', { name: 'Disattiva guida' })).toBeVisible();
  await page.reload();
  await expect(row(page, lastName).getByText('attiva', { exact: true })).toBeVisible();
});

test('a guide without languages is not saved', async ({ page }) => {
  const lastName = uniqueLastName();
  await fillNewGuide(page, lastName);

  await press(page, 'Salva modifiche');

  await expect(page.getByRole('alert')).toHaveText('Scegli almeno una lingua.');
  await expect(box(page, 'Italiano')).toBeFocused();
  await expect(page.getByLabel('Cognome')).toHaveValue(lastName);
  // Leaving now asks first, since what was typed is not saved.
  let question = '';
  page.once('dialog', (dialog) => {
    question = dialog.message();
    void dialog.accept();
  });
  await press(page, '‹ Torna all’elenco');
  await expect(listTitle(page)).toBeVisible();
  expect(question).toContain('modifiche non salvate');
  await expect(row(page, lastName)).toHaveCount(0);
});
