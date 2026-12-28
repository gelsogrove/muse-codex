import { bookForEntrance, expect, moveToNow, signIn, test } from './fixtures';

// A trace would keep the passwords, the session cookies and the codes.
test.use({ trace: 'off' });

test('the list of the administrator says «da fare», then «entrato» once the operator has registered', async ({
  page,
  browser,
  request,
  admin,
  operator,
}) => {
  const booking = await bookForEntrance(request, admin);
  moveToNow(booking.id);

  await signIn(page, admin);
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Prenotazioni' }).click();
  const row = page.getByRole('row').filter({ hasText: booking.contactName });
  await expect(row.getByRole('cell', { name: 'da fare', exact: true })).toBeVisible();

  // The operator has a browser of their own: in one browser there is one session at a time.
  const phone = await browser.newContext();
  const entrance = await phone.newPage();
  await entrance.goto('/ingresso');
  await entrance.getByLabel('Nome utente').fill(operator.username);
  await entrance.getByLabel('Password').fill(operator.password);
  await entrance.getByRole('button', { name: 'Entra' }).click();
  await entrance.getByRole('button', { name: 'Inserisci il codice a mano' }).click();
  await entrance.getByLabel('Codice della prenotazione').fill(booking.code);
  await entrance.getByRole('button', { name: 'Verifica' }).click();
  await entrance.getByRole('button', { name: 'Registra ingresso' }).click();
  await expect(entrance.getByRole('heading', { name: 'Ingresso registrato' })).toBeVisible();
  await phone.close();

  // Reads the day again: the booking is of today.
  await page.getByRole('button', { name: 'Oggi', exact: true }).click();

  await expect(row.getByRole('cell', { name: 'entrato', exact: true })).toBeVisible();
  await expect(row.getByRole('cell', { name: 'da fare', exact: true })).toBeHidden();
});
