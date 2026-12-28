import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const WIDTH = 375;
const REFUSED = 'Con questo accesso non puoi entrare in questa pagina.';

const formTitle = (page: Page) => page.getByRole('heading', { name: 'Accesso operatore' });
const areaTitle = (page: Page) => page.getByRole('heading', { name: "Area dell'operatore" });
const adminArea = (page: Page) => page.getByRole('heading', { name: 'Area amministrativa' });

async function submitLogin(page: Page, { username, password }: { username: string; password: string }) {
  await page.getByLabel('Nome utente').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Entra' }).click();
}

/** Asked from the page: only the browser sends its Secure cookie to the test stack. */
const statusOf = (page: Page, path: string) => page.evaluate(async (url) => (await fetch(url)).status, path);

const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

// The operator works on a phone. A trace would keep the passwords and the session cookies.
test.use({ viewport: { width: WIDTH, height: 700 }, trace: 'off' });

test('without a session every operator address is refused', async ({ request }) => {
  expect((await request.get('/api/operator/me')).status()).toBe(401);
  expect((await request.get('/api/operator/anything')).status()).toBe(401);
  expect((await request.post('/api/operator/anything', { data: {} })).status()).toBe(401);
});

test('the operator logs in, stays in after a reload and logs out, with no horizontal scroll', async ({
  page,
  operator,
}) => {
  await page.goto('/ingresso');
  await expect(formTitle(page)).toBeVisible();
  expect(await pageWidth(page)).toBeLessThanOrEqual(WIDTH);

  await submitLogin(page, operator);
  await expect(areaTitle(page)).toBeVisible();
  await expect(page.getByText(operator.username)).toBeVisible();
  expect(await pageWidth(page)).toBeLessThanOrEqual(WIDTH);

  await page.reload();
  await expect(areaTitle(page)).toBeVisible();
  expect(await statusOf(page, '/api/operator/me')).toBe(200);

  await page.getByRole('button', { name: 'Esci' }).click();
  await expect(formTitle(page)).toBeVisible();
  expect(await statusOf(page, '/api/operator/me')).toBe(401);
});

test('a logged-in operator does not see the administration area', async ({ page, operator }) => {
  await page.goto('/ingresso');
  await submitLogin(page, operator);
  await expect(areaTitle(page)).toBeVisible();

  await page.goto('/admin');

  await expect(page.getByRole('heading', { name: 'Accesso amministratore' })).toBeVisible();
  await expect(adminArea(page)).toBeHidden();
  expect(await statusOf(page, '/api/admin/me')).toBe(403);
});

test('the operator cannot log in from the administration page', async ({ page, operator }) => {
  await page.goto('/admin');

  await submitLogin(page, operator);

  await expect(page.getByRole('alert')).toHaveText(REFUSED);
  await expect(adminArea(page)).toBeHidden();
  // The session just opened is closed.
  expect(await statusOf(page, '/api/operator/me')).toBe(401);
});

test('the administrator cannot log in from the operator page', async ({ page, admin }) => {
  await page.goto('/ingresso');

  await submitLogin(page, admin);

  await expect(page.getByRole('alert')).toHaveText(REFUSED);
  await expect(areaTitle(page)).toBeHidden();
  expect(await statusOf(page, '/api/admin/me')).toBe(401);
});
