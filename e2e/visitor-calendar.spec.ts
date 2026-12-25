import { expect, test } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off', locale: 'it-IT' });

/**
 * The second Thursday of next month, and the Tuesday before it: never a day of the special closures
 * of the initial calendar, and the administrator's specs only close Wednesdays.
 */
function testDays() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [year, month] = today.split('-').map(Number);
  const first = new Date(Date.UTC(year, month, 1));
  const thursday = 1 + ((4 - first.getUTCDay() + 7) % 7) + 7;
  const name = (day: number) =>
    new Intl.DateTimeFormat('it-IT', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month, day)));
  const title = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month)),
  );
  return { month: new RegExp(`^${title}$`, 'i'), thursday: name(thursday), tuesday: name(thursday - 2) };
}

test('the visitor sees the visits that can be booked in the chosen language', async ({ page, guide }) => {
  const { month, thursday, tuesday } = testDays();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Quando desidera venire?' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page).toHaveTitle('Prenota una visita guidata · Museo del Codex');

  await page.getByLabel('Lingua della visita').selectOption({ label: guide });
  // The calendar opens on this month or on the next one, depending on the day the test runs.
  const next = page.getByRole('button', { name: 'Mese successivo' });
  await expect(next).toBeVisible();
  if (!(await page.getByRole('heading', { name: month }).isVisible())) {
    await next.click();
  }
  await expect(page.getByRole('heading', { name: month })).toBeVisible();

  await expect(page.getByRole('button', { name: `${tuesday}, nessuna visita disponibile` })).toBeDisabled();
  await page.getByRole('button', { name: thursday, exact: true }).click();
  await expect(page.getByRole('heading', { name: /orari disponibili/ })).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveText(['10:00']);
});

test('a language without guides says so, with the contacts of the museum', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('Lingua della visita').selectOption({ label: 'Spagnolo' });

  await expect(page.getByText('Nei prossimi tre mesi non ci sono visite nella lingua scelta.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mese successivo' })).toBeHidden();
  await expect(page.getByRole('link', { name: 'info@museocodexrossano.it' })).toBeVisible();
});
