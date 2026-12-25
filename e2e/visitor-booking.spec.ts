import type { Page } from '@playwright/test';
import { expect, nextMonthDay, openCalendar, test as base } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
base.use({ trace: 'off', locale: 'it-IT' });

// The test that books needs a slot of its own, also when repeated twice: Friday, then Saturday. Desktop
// and mobile already differ by the language of the guide.
const booking = base.extend({
  // Playwright requires the destructuring pattern, even with no fixture to read.
  // eslint-disable-next-line no-empty-pattern
  guideWeekday: async ({}, use, testInfo) => {
    await use([5, 6][testInfo.repeatEachIndex % 2]);
  },
});

// Only the school tariff: its price is never changed by the specs of the administrator.
const schools = (page: Page) => page.getByRole('textbox', { name: 'Scuole', exact: true });
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

async function chooseVisit(page: Page, language: string, weekday: number) {
  const day = nextMonthDay(weekday);
  await openCalendar(page, language, day.month);
  await press(page, day.name);
  await press(page, '10:00');
  await press(page, 'Continua');
  await expect(title(page, 'Chi partecipa?')).toBeFocused();
}

booking('the visitor books a visit, which then leaves the calendar', async ({ page, guide, guideWeekday }) => {
  await chooseVisit(page, guide, guideWeekday);

  await schools(page).fill('4');
  await expect(page.getByRole('main')).toContainText(/Totale · 4 persone\s*32\s€/);
  await press(page, 'Continua');

  await expect(title(page, 'I suoi dati')).toBeFocused();
  await page.getByLabel('Nome e cognome').fill('Visitatore Prova');
  await page.getByLabel('Email').fill('visitatore@example.com');
  await page.getByLabel('Telefono').fill('+39 000 0000000');
  await press(page, 'Paga e conferma');

  await expect(title(page, 'Prenotazione confermata')).toBeVisible();
  await expect(page.getByRole('main')).toContainText(/Totale pagato\s*32\s€/);
  // The visitor sees the first name of the guide only.
  await expect(page.getByRole('main')).toContainText(/Guida\s*Prova/);

  const day = nextMonthDay(guideWeekday);
  await openCalendar(page, guide, day.month);
  await expect(page.getByRole('button', { name: `${day.name}, nessuna visita disponibile` })).toBeDisabled();
});

base('a group too small does not go on', async ({ page, guide, guideWeekday }) => {
  await chooseVisit(page, guide, guideWeekday);

  await schools(page).fill('3');
  await press(page, 'Continua');

  await expect(
    page.getByRole('alert').filter({ hasText: 'Il gruppo deve essere da 4 a 16 persone. Persone indicate: 3.' }),
  ).toBeVisible();
  await expect(title(page, 'Chi partecipa?')).toBeVisible();
});
