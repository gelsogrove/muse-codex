import type { Page } from '@playwright/test';
import de from '../backend/src/shared/de';
import it from '../backend/src/shared/it';
import { fullDay, monthTitle } from '../backend/src/shared/visitText';
import { expect, nextMonthDay, openCalendar, test } from './fixtures';

/** The narrowest screen the booking must fit in. */
const WIDTH = 375;

// A trace of a failed test would keep the password and the session cookie of the test administrator.
test.use({ trace: 'off', viewport: { width: WIDTH, height: 667 } });

/** Nothing sticks out on the side: the content is no wider than the screen. */
async function expectNoSideScroll(page: Page, step: string) {
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: step })
    .toBeLessThanOrEqual(WIDTH);
}

// German has the longest words. A weekday each, for the guided visit: the limit of simultaneous visits
// saved by another spec counts them all, and next month no other spec books a guide on a Thursday or a Sunday.
const PAGES = [
  { language: 'it', locale: 'it-IT', texts: it, who: /^Visitatori/, weekday: 4 },
  { language: 'de', locale: 'de-DE', texts: de, who: /^Besucher/, weekday: 0 },
] as const;

for (const { language, locale, texts, who, weekday } of PAGES) {
  test.describe(`on a screen ${WIDTH} px wide, in ${language}`, () => {
    test.use({ locale, guideWeekday: weekday });

    test('the whole booking is made without scrolling sideways', async ({ page, guide }) => {
      const press = (name: string) => page.getByRole('button', { name, exact: true }).click();
      const shows = async (title: string) => {
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
        await expectNoSideScroll(page, title);
      };
      const { day } = nextMonthDay(weekday);

      await page.goto('/');
      await shows(texts['who.title']);

      await openCalendar(page, new RegExp(`^${monthTitle(language, day.slice(0, 7))}$`, 'i'), who, texts);
      await shows(texts['booking.title']);

      await press(fullDay(language, day));
      await press('10:00');
      // The name of the guide of this test, with the flag of the language.
      const named = page.getByRole('radio', { name: new RegExp(`^${guide.name} `) });
      await named.check();
      await expectNoSideScroll(page, 'day, time and guide');

      await press(texts['actions.continue']);
      await shows(texts['participants.title']);
      // Every tariff, also those behind the button.
      await press(texts['participants.otherTariffs']);
      await page.getByRole('textbox', { name: texts['tariff.reduced'], exact: true }).fill('4');
      await expectNoSideScroll(page, 'participants, with every tariff');

      await press(texts['actions.continue']);
      await shows(texts['contact.title']);
      await page.getByLabel(texts['contact.name']).fill('Referente Fittizio');
      await page.getByLabel(texts['contact.email']).fill('visitatore@example.com');
      await page.getByLabel(texts['contact.phone']).fill('+39 000 0000000');
      await expectNoSideScroll(page, 'contact, filled in');

      await press(texts['payment.confirm']);
      await expect(page.getByRole('img', { name: texts['confirmation.qrCode'] })).toBeVisible();
      await shows(texts['confirmation.title']);
    });
  });
}
