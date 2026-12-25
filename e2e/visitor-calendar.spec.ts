import { expect, nextMonthDay, openCalendar, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off', locale: 'it-IT' });

test('the visitor sees the visits that can be booked in the chosen language, and chooses one', async ({ page, guide }) => {
  const thursday = nextMonthDay(4);
  await openCalendar(page, guide, thursday.month);
  await expect(page.getByRole('heading', { name: 'Quando desidera venire?' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page).toHaveTitle('Prenota una visita guidata · Museo del Codex');

  // Nobody leads visits on Tuesdays in this language.
  await expect(page.getByRole('button', { name: `${nextMonthDay(2).name}, nessuna visita disponibile` })).toBeDisabled();
  await page.getByRole('button', { name: thursday.name, exact: true }).click();
  await expect(page.getByRole('heading', { name: /orari disponibili/ })).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveText(['10:00']);
  await page.getByRole('button', { name: 'Continua' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Scelga un orario per continuare.' })).toBeVisible();
  await page.getByRole('button', { name: '10:00' }).click();
  await expect(page.getByRole('button', { name: '10:00' })).toHaveAttribute('aria-pressed', 'true');
});

test('a language without guides says so, with the contacts of the museum', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('Lingua della visita').selectOption({ label: 'Spagnolo' });

  await expect(page.getByText('Nei prossimi tre mesi non ci sono visite nella lingua scelta.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mese successivo' })).toBeHidden();
  await expect(page.getByRole('link', { name: 'info@museocodexrossano.it' })).toBeVisible();
});
