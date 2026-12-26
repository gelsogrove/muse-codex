import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import jsQR from 'jsqr';
import { CODE, expect, nextMonthDay, openCalendar, readEmail, test as base } from './fixtures';

// A trace of a failed test would keep the password and the session cookie of the test administrator.
base.use({ trace: 'off', locale: 'it-IT' });

// The test that books a guide keeps to two guided visits at one time, the lowest limit another spec may
// save for a moment: Friday, then Saturday when repeated.
const booking = base.extend({
  // Playwright requires the destructuring pattern, even with no fixture to read.
  // eslint-disable-next-line no-empty-pattern
  guideWeekday: async ({}, use, testInfo) => {
    await use([5, 6][testInfo.repeatEachIndex % 2]);
  },
});

// Only the reduced tariff: the specs of the administrator change the price of the full ticket only.
const reduced = (page: Page) => page.getByRole('textbox', { name: 'Ridotto', exact: true });
/** A visitor finds it behind a button. */
const openReduced = (page: Page) => press(page, 'Altre tariffe');
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
/** The code of the booking, written below its QR code. */
const bookingCode = (page: Page) => page.getByText(CODE);

/** What a reader finds in the QR code as it is seen on the screen. The browser opens the picture. */
async function readQrCode(page: Page) {
  const picture = await page.getByRole('img', { name: 'QR code della prenotazione' }).screenshot({ scale: 'css' });
  const { pixels, width, height } = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    return { pixels: Array.from(data), width: image.width, height: image.height };
  }, `data:image/png;base64,${picture.toString('base64')}`);
  return jsQR(new Uint8ClampedArray(pixels), width, height)?.data;
}

const guideChoice = (page: Page, { name, language }: { name: string; language: string }) =>
  page.getByRole('radio', { name: `${name} Visita in ${language}` });
const noGuide = (page: Page) => page.getByRole('radio', { name: 'Senza guida Solo il biglietto' });

/** The day and the entry time: the guide is left to the test. */
async function chooseTime(page: Page, weekday: number) {
  const day = nextMonthDay(weekday);
  await openCalendar(page, day.month);
  await press(page, day.name);
  await press(page, '10:00');
}

async function goOn(page: Page) {
  await press(page, 'Continua');
  await expect(title(page, 'Chi partecipa?')).toBeFocused();
}

/** The day booked, as sent to the server. */
async function payAsVisitor(page: Page, email = 'visitatore@example.com') {
  await press(page, 'Continua');
  await expect(title(page, 'I suoi dati')).toBeFocused();
  // Unlike any other word of the confirmation: the PDF is searched for them.
  await page.getByLabel('Nome e cognome').fill('Referente Fittizio');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Telefono').fill('+39 000 0000000');
  const [request] = await Promise.all([page.waitForRequest('**/api/bookings'), press(page, 'Paga e conferma')]);
  await expect(title(page, 'Prenotazione confermata')).toBeVisible();
  return (request.postDataJSON() as { day: string }).day;
}

booking('the visitor books a guide, who is then no longer free at that time', async ({ page, guide, guideWeekday }) => {
  await chooseTime(page, guideWeekday);
  await guideChoice(page, guide).check();
  await goOn(page);

  await openReduced(page);
  await reduced(page).fill('4');
  await expect(page.getByRole('main')).toContainText(/Guida · 4 × 5\s€/);
  await expect(page.getByRole('main')).toContainText(/Totale · 4 persone\s*40\s€\s*IVA inclusa/);
  const day = await payAsVisitor(page);

  await expect(page.getByRole('main')).toContainText(/Totale pagato\s*40\s€ · IVA inclusa/);
  // The visitor sees the first name of the guide only.
  // With the language of the visit after the name, written with a capital letter.
  const language = guide.language.charAt(0).toUpperCase() + guide.language.slice(1);
  await expect(page.getByRole('main')).toContainText(new RegExp(`Guida\\s*${guide.name} \\(${language}\\)`));
  // The surname as the fixture makes it: the random code could hold "E2E-" by chance.
  await expect(page.getByRole('main')).not.toContainText(/E2E-[0-9a-f]{8}/);

  await expect(bookingCode(page)).toBeVisible();
  const code = await bookingCode(page).innerText();
  expect(await readQrCode(page)).toBe(code);

  const [download] = await Promise.all([page.waitForEvent('download'), press(page, 'Scarica il QR code in PDF')]);
  expect(download.suggestedFilename()).toBe(`museo-codex-${day}.pdf`);
  // One character for each byte, as the texts are written in the file.
  const pdf = await readFile(await download.path(), 'latin1');
  expect(pdf.startsWith('%PDF-')).toBe(true);
  expect(pdf).toContain(`(${code}) Tj`);
  // Nothing of who books, and no total: \x80 is the euro sign in the file.
  for (const absent of ['Referente', 'Fittizio', 'visitatore@example.com', '000 0000000', 'Totale', '\x80']) {
    expect(pdf).not.toContain(absent);
  }

  // The time can still be booked: the guide is not there any more.
  await chooseTime(page, guideWeekday);
  await expect(noGuide(page)).toBeChecked();
  await expect(guideChoice(page, guide)).toHaveCount(0);
});

base('the visitor books the tickets only, without a guide', async ({ page }) => {
  await chooseTime(page, 4);
  await expect(noGuide(page)).toBeChecked();
  await goOn(page);

  // Fewer people than the minimum of a guided group, whatever another spec has saved.
  await openReduced(page);
  await reduced(page).fill('2');
  await expect(page.getByRole('main')).toContainText(/Totale · 2 persone\s*10\s€\s*IVA inclusa/);
  await expect(page.getByText(/^Guida ·/)).toHaveCount(0);
  await payAsVisitor(page);

  await expect(page.getByRole('main')).toContainText(/Guida\s*Senza guida\s*Persone/);
  await expect(bookingCode(page)).toBeVisible();
  await expect(page.getByRole('main')).toContainText(/Totale pagato\s*10\s€ · IVA inclusa/);
});

base('a resident pays the reduced ticket, the first one shown', async ({ page }) => {
  const day = nextMonthDay(4);
  await openCalendar(page, day.month, /^Residenti a Corigliano-Rossano/);
  await press(page, day.name);
  await press(page, '10:00');
  await goOn(page);

  await expect(page.getByRole('textbox').first()).toHaveAccessibleName('Ridotto residenti');
  await page.getByRole('textbox', { name: 'Ridotto residenti' }).fill('2');

  await expect(page.getByRole('main')).toContainText(/Totale · 2 persone\s*10\s€\s*IVA inclusa/);
  await payAsVisitor(page);
  await expect(page.getByRole('main')).toContainText(/Totale pagato\s*10\s€ · IVA inclusa/);
});

base('a group of the wrong size does not go on', async ({ page, guide, guideWeekday }) => {
  // The minimum depends on what the administrator's spec has saved so far; the maximum is always 16.
  const refused = (people: number) =>
    page
      .getByRole('alert')
      .filter({ hasText: new RegExp(`Il gruppo deve essere da \\d+ a 16 persone\\. Persone indicate: ${people}\\.`) });
  await chooseTime(page, guideWeekday);
  await guideChoice(page, guide).check();
  await goOn(page);

  // Too few is said only when the visitor wants to go on.
  await press(page, 'Continua');
  await expect(refused(0)).toBeVisible();
  await expect(title(page, 'Chi partecipa?')).toBeVisible();

  await openReduced(page);
  await reduced(page).fill('17');
  await press(page, 'Continua');
  await expect(refused(17)).toBeVisible();
  await expect(title(page, 'Chi partecipa?')).toBeVisible();
});

base('the visitor receives by email the same PDF as the page', async ({ page, request }) => {
  // Of this run only, to find its email among those of the other tests.
  const address = `visitatore-${randomUUID()}@example.com`;
  await chooseTime(page, 4);
  await goOn(page);
  await openReduced(page);
  await reduced(page).fill('2');
  await payAsVisitor(page, address);

  const code = await bookingCode(page).innerText();
  const [download] = await Promise.all([page.waitForEvent('download'), press(page, 'Scarica il QR code in PDF')]);

  const message = await readEmail(request, address);
  expect(message.Attachments.map(({ FileName }) => FileName)).toEqual([download.suggestedFilename()]);
  // Byte for byte.
  expect(message.attachment.equals(await readFile(await download.path()))).toBe(true);
  expect(message.Text).toContain(code);
});
