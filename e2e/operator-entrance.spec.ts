import type { Page } from '@playwright/test';
import { qrModules } from '../backend/src/shared/qrModules';
import { adminHeaders, bookForEntrance, expect, moveToNow, test } from './fixtures';

const WIDTH = 375;

// The operator works on a phone. A trace would keep the passwords, the session cookies and the codes.
test.use({ viewport: { width: WIDTH, height: 700 }, trace: 'off' });

const title = (page: Page, name: string) => page.getByRole('heading', { level: 2, name });
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

/** No screen is wider than the phone. */
async function fitsThePhone(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(WIDTH);
}

async function signInAtEntrance(page: Page, { username, password }: { username: string; password: string }) {
  await page.goto('/ingresso');
  await page.getByLabel('Nome utente').fill(username);
  await page.getByLabel('Password').fill(password);
  await press(page, 'Entra');
  await expect(page.getByRole('heading', { name: "Area dell'operatore" })).toBeVisible();
}

async function verify(page: Page, code: string) {
  await press(page, 'Inserisci il codice a mano');
  await page.getByLabel('Codice della prenotazione').fill(code);
  await press(page, 'Verifica');
}

async function expectRefusal(page: Page, ...texts: string[]) {
  await expect(title(page, 'Non può entrare')).toBeVisible();
  for (const text of texts) {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  await fitsThePhone(page);
}

/** Every address asked by the page from now on. */
function addressesOf(page: Page): string[] {
  const addresses: string[] = [];
  page.on('request', (request) => addresses.push(request.url()));
  return addresses;
}

/** The code is in none of them, however it is written, and the page is still the one of the entrance. */
async function expectCodeInNoAddress(page: Page, addresses: string[], code: string) {
  await expect(page).toHaveURL(/\/ingresso$/);
  expect(addresses.some((address) => address.includes('/api/operator/entrances'))).toBe(true);
  const plain = code.replaceAll('-', '').toLowerCase();
  expect(addresses.filter((address) => address.replaceAll('-', '').toLowerCase().includes(plain))).toEqual([]);
}

test('without a session the entrance is refused', async ({ request }) => {
  const data = { code: '0000-0000-0000' };

  expect((await request.post('/api/operator/entrance-checks', { data })).status()).toBe(401);
  expect((await request.post('/api/operator/entrances', { data })).status()).toBe(401);
});

test('the operator writes the code by hand and registers the entrance, only once', async ({
  page,
  request,
  admin,
  operator,
}) => {
  const booking = await bookForEntrance(request, admin);
  const start = moveToNow(booking.id);
  const written = booking.code.replaceAll('-', '').toLowerCase();
  const addresses = addressesOf(page);
  await signInAtEntrance(page, operator);
  await expect(title(page, 'Scansiona il biglietto')).toBeVisible();
  await fitsThePhone(page);

  await press(page, 'Inserisci il codice a mano');
  await expect(title(page, 'Inserisci il codice')).toBeVisible();
  await fitsThePhone(page);
  await page.getByLabel('Codice della prenotazione').fill(written);
  await press(page, 'Verifica');

  await expect(title(page, 'Può entrare')).toBeVisible();
  await expect(page.getByRole('term')).toHaveText(['Referente', 'Persone', 'Orario', 'Guida']);
  await expect(page.getByRole('definition')).toHaveText([booking.contactName, '2', start, 'Senza guida']);
  await fitsThePhone(page);
  await press(page, 'Registra ingresso');

  await expect(title(page, 'Ingresso registrato')).toBeVisible();
  await fitsThePhone(page);
  await press(page, 'Scansiona un altro');
  await verify(page, written);

  await expectRefusal(page);
  await expect(page.getByText(/^Codice già usato alle \d{2}:\d{2}$/)).toBeVisible();
  await expectCodeInNoAddress(page, addresses, booking.code);
});

test('the operator scans the QR code of the booking, then the camera is off', async ({
  page,
  request,
  admin,
  operator,
}) => {
  const booking = await bookForEntrance(request, admin);
  moveToNow(booking.id);
  // In place of the camera, a canvas: blank until the ticket is held up, then with the QR code of the booking, as the
  // application draws it. The video, the reading and the server are the real ones.
  await page.addInitScript(({ size, runs }) => {
    const MODULE = 8;
    const camera = window as unknown as { ticketShown?: boolean; stream?: MediaStream };
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size * MODULE;
      const context = canvas.getContext('2d')!;
      // Drawn again and again: a canvas that does not change sends no frame.
      setInterval(() => {
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#000';
        for (const [x, y, length] of camera.ticketShown ? runs : []) {
          context.fillRect(x * MODULE, y * MODULE, length * MODULE, MODULE);
        }
      }, 100);
      camera.stream = canvas.captureStream(10);
      return camera.stream;
    };
  }, qrModules(booking.code));
  const cameraState = () =>
    page.evaluate(() => (window as unknown as { stream?: MediaStream }).stream?.getTracks()[0].readyState);
  const addresses = addressesOf(page);
  await signInAtEntrance(page, operator);
  await expect(page.getByText('Inquadra il QR code del visitatore')).toBeVisible();
  await expect.poll(cameraState).toBe('live');
  await fitsThePhone(page);

  await page.evaluate(() => {
    (window as unknown as { ticketShown: boolean }).ticketShown = true;
  });

  await expect(title(page, 'Può entrare')).toBeVisible();
  await expect(page.getByText(booking.contactName)).toBeVisible();
  expect(await cameraState()).toBe('ended');
  await press(page, 'Registra ingresso');
  await expect(title(page, 'Ingresso registrato')).toBeVisible();
  await expectCodeInNoAddress(page, addresses, booking.code);
});

test('of two registrations sent together only one goes through', async ({ request, admin, operator }) => {
  const booking = await bookForEntrance(request, admin);
  moveToNow(booking.id);
  // The login through the API is the same for both roles.
  const headers = await adminHeaders(request, operator);
  const register = () => request.post('/api/operator/entrances', { headers, data: { code: booking.code } });

  const responses = await Promise.all([register(), register()]);

  expect(responses.map((response) => response.status()).sort()).toEqual([204, 409]);
  const refused = responses.find((response) => response.status() === 409)!;
  expect(await refused.json()).toMatchObject({ code: 'ALREADY_ENTERED' });
});

test('a booking of another day does not get in, and the operator reads which day', async ({
  page,
  request,
  admin,
  operator,
}) => {
  const booking = await bookForEntrance(request, admin);
  await signInAtEntrance(page, operator);

  await verify(page, booking.code);

  await expectRefusal(page, 'Prenotazione di un altro giorno', `È per ${booking.dayName} alle ${booking.start}.`);
  await expect(page.getByText(booking.contactName)).toBeHidden();
});

test('a booking cancelled by the administrator does not get in', async ({ page, request, admin, operator }) => {
  const booking = await bookForEntrance(request, admin);
  const cancelled = await request.put(`/api/admin/bookings/${booking.id}/status`, {
    headers: booking.headers,
    data: { status: 'cancelled' },
  });
  expect(cancelled.status()).toBe(204);
  await signInAtEntrance(page, operator);

  await verify(page, booking.code);

  await expectRefusal(page, 'Prenotazione cancellata');
});

test('a code that does not exist is not recognised', async ({ page, operator }) => {
  await signInAtEntrance(page, operator);

  await verify(page, '0000-0000-0000');

  await expectRefusal(page, 'Codice non riconosciuto');
});
