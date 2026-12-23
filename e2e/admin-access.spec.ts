import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const formTitle = (page: Page) => page.getByRole('heading', { name: 'Accesso amministratore' });
const areaTitle = (page: Page) => page.getByRole('heading', { name: 'Area amministrativa' });

async function submitLogin(page: Page, username: string, password: string) {
  await page.getByLabel('Nome utente').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Entra' }).click();
}

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

test.beforeEach(async ({ page }) => {
  await page.goto('/admin');
});

test('the administrator logs in, stays in after a reload and logs out', async ({ page, admin }) => {
  await expect(formTitle(page)).toBeVisible();

  await submitLogin(page, admin.username, admin.password);
  await expect(areaTitle(page)).toBeVisible();
  await expect(page.getByText(admin.username)).toBeVisible();

  await page.reload();
  await expect(areaTitle(page)).toBeVisible();

  await page.getByRole('button', { name: 'Esci' }).click();
  await expect(formTitle(page)).toBeVisible();

  await page.reload();
  await expect(formTitle(page)).toBeVisible();
  await expect(areaTitle(page)).toBeHidden();
});

test('a wrong password does not open the administration area', async ({ page, admin }) => {
  await submitLogin(page, admin.username, 'not-the-password');

  await expect(page.getByRole('alert')).toHaveText('Nome utente o password non corretti.');
  await expect(page.getByLabel('Nome utente')).toHaveValue(admin.username);
  await expect(page.getByLabel('Password')).toHaveValue('');
  await expect(areaTitle(page)).toBeHidden();
});

test('the sixth attempt is refused even with the right password', async ({ page, admin }) => {
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    await submitLogin(page, admin.username, 'not-the-password');
    await expect(page.getByLabel('Password')).toHaveValue('');
  }

  await submitLogin(page, admin.username, admin.password);

  await expect(page.getByRole('alert')).toHaveText('Troppi tentativi. Riprova tra 15 minuti.');
  await expect(areaTitle(page)).toBeHidden();
});
