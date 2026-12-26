import { expect, nextMonthDay, openCalendar, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off', locale: 'it-IT' });

test('the time is chosen first, then a guide if the visitor wants one', async ({ page, guide }) => {
  const thursday = nextMonthDay(4);
  await openCalendar(page, thursday.month);
  await expect(page.getByRole('heading', { name: 'Quando desidera venire?' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page).toHaveTitle('Prenota una visita · Museo del Codex');

  await page.getByRole('button', { name: thursday.name, exact: true }).click();
  await expect(page.getByRole('heading', { name: /orari disponibili/ })).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continua' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Scelga un orario per continuare.' })).toBeVisible();

  await page.getByRole('button', { name: '10:00', exact: true }).click();

  await expect(page.getByRole('button', { name: '10:00', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const choice = page.getByRole('group', { name: 'Vuole una guida?' });
  await expect(choice).toHaveAccessibleDescription('Facoltativa, 5 € in più a persona.');
  await expect(choice.getByRole('radio', { name: 'Senza guida Solo il biglietto' })).toBeChecked();
  // Other specs may add guides at the same time, but nobody creates guides in Spanish.
  await expect(choice.getByRole('radio', { name: /Visita in spagnolo$/ })).toHaveCount(0);
  const named = choice.getByRole('radio', { name: `${guide.name} Visita in ${guide.language}` });
  await named.check();
  await expect(named).toBeChecked();
});

test('schools and large groups see the contacts only, without the calendar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('radio', { name: 'Visitatori Fino a 16 persone' })).toBeChecked();

  await page.getByRole('radio', { name: 'Scuola o gruppo numeroso Scolaresche, o più di 16 persone' }).check();
  await page.getByRole('button', { name: 'Continua' }).click();

  await expect(page.getByRole('link', { name: 'info@museocodexrossano.it' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mese successivo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Indietro' }).click();
  await expect(page.getByRole('heading', { name: 'Chi siete?' })).toBeVisible();
});

test.describe('with a browser in English', () => {
  test.use({ locale: 'en-US' });

  test('the visitor changes the page to Italian, and finds it so after a reload', async ({ page }) => {
    const italian = async () => {
      await expect(page.getByRole('heading', { name: 'Chi siete?' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Italiano', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('html')).toHaveAttribute('lang', 'it');
      await expect(page).toHaveTitle('Prenota una visita · Museo del Codex');
    };
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();

    await page.getByRole('button', { name: 'Italiano', exact: true }).click();
    await italian();
    await page.reload();

    await italian();
  });
});
