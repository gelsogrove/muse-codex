import { mkdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, signIn, test as base } from './fixtures';

/** The screen appears once the configuration has been read. */
async function waitForScreen(page: Page) {
  await expect(page.getByRole('heading', { name: 'Calendario · aperture e orari' })).toBeVisible();
}

/**
 * «Salva» replaces the one configuration of the application: two repetitions of a test that save it
 * at the same time would overwrite each other. The lock is a folder, shared by all the workers.
 */
const test = base.extend<{ exclusivePage: Page }>({
  /** The page, while this test is the only one that can save the configuration. */
  exclusivePage: async ({ page }, use, testInfo) => {
    const lock = join(testInfo.project.outputDir, 'calendar-settings.lock');
    mkdirSync(testInfo.project.outputDir, { recursive: true });
    await expect
      .poll(
        () => {
          try {
            mkdirSync(lock);
            return true;
          } catch {
            return false;
          }
        },
        { timeout: 20_000 },
      )
      .toBe(true);
    try {
      // Read again now that no one else is saving.
      await page.reload();
      await waitForScreen(page);
      await use(page);
    } finally {
      rmdirSync(lock);
    }
  },
});

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off' });

test.beforeEach(async ({ page, admin }) => {
  await signIn(page, admin);
  await waitForScreen(page);
});

function format(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('it-IT', options).format(date);
}

/**
 * A Wednesday, open by the initial rules, `monthsAhead` months from today. Each test has its own
 * month, and each repetition its own week: they do not touch each other's days.
 */
function wednesday(monthsAhead: number, repetition: number) {
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth() + monthsAhead, 1);
  const day = 1 + ((3 - first.getDay() + 7) % 7) + 7 * (1 + (repetition % 3));
  const date = new Date(first.getFullYear(), first.getMonth(), day);
  return {
    monthsAhead,
    day: String(day).padStart(2, '0'),
    month: String(date.getMonth() + 1).padStart(2, '0'),
    name: format(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    monthTitle: format(date, { month: 'long', year: 'numeric' }),
    yearlyName: format(date, { day: 'numeric', month: 'long' }),
  };
}

type TestDay = ReturnType<typeof wednesday>;

/** Moves the calendar to the month of the day and returns its button. */
async function showDay(page: Page, { monthsAhead, monthTitle, name }: TestDay) {
  for (let step = 0; step < monthsAhead; step += 1) {
    await page.getByRole('button', { name: 'Mese successivo' }).click();
  }
  await expect(page.getByRole('heading', { name: new RegExp(`^${monthTitle}$`, 'i') })).toBeVisible();
  const day = page.getByRole('button', { name: new RegExp(`^${name}, (aperto|chiuso)$`) });
  await expect(day).toBeVisible();
  return day;
}

async function save(page: Page) {
  await page.getByRole('button', { name: 'Salva' }).click();
}

test('a day closed by the administrator stays closed after a reload', async ({ page }, testInfo) => {
  const target = wednesday(2, testInfo.repeatEachIndex);
  const day = await showDay(page, target);
  // A previous run may have left the day closed.
  if ((await day.getAttribute('aria-label'))?.endsWith('chiuso')) {
    await day.click();
  }
  await expect(day).toHaveAccessibleName(`${target.name}, aperto`);

  await day.click();
  await expect(day).toHaveAccessibleName(`${target.name}, chiuso`);

  await page.reload();
  await expect(await showDay(page, target)).toHaveAccessibleName(`${target.name}, chiuso`);
});

test('a new special closure is saved and shown in the calendar', async ({ exclusivePage: page }, testInfo) => {
  const target = wednesday(3, testInfo.repeatEachIndex);
  const remove = page.getByRole('button', { name: `Togli la chiusura: ${target.yearlyName}`, exact: true });
  const saved = page.getByRole('status').filter({ hasText: 'Modifiche salvate.' });
  // A previous run may have left the closure there.
  if ((await remove.count()) > 0) {
    await remove.click();
    await save(page);
    await expect(saved).toBeVisible();
  }
  const day = await showDay(page, target);
  await expect(day).toHaveAccessibleName(`${target.name}, aperto`);

  await page.getByRole('button', { name: '+ Aggiungi data' }).click();
  const form = page.getByRole('group', { name: 'Nuova chiusura' });
  await form.getByLabel('Mese').selectOption(target.month);
  await form.getByLabel('Giorno').selectOption(target.day);
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click();
  await save(page);

  await expect(saved).toBeVisible();
  await expect(day).toHaveAccessibleName(`${target.name}, chiuso`);
});

test('a refused configuration shows why and leaves the previous one', async ({ page }) => {
  const editSummer = () => page.getByRole('button', { name: 'Modifica Estate' }).click();
  const morningEnd = page.getByLabel('Mattina alle');
  await editSummer();
  const previous = await morningEnd.inputValue();

  // The visit of 11:30 would end after the morning.
  await morningEnd.fill('12:00');
  await save(page);

  await expect(page.getByRole('alert')).toContainText('Controlla gli orari');
  await expect(morningEnd).toHaveValue('12:00');
  await page.reload();
  await editSummer();
  await expect(morningEnd).toHaveValue(previous);
});
