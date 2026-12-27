import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createAdminBooking,
  fetchBooking,
  fetchBookingOptions,
  fetchBookings,
} from '../../../api/adminBookings';
import { BookingsPage } from './BookingsPage';
import { annaDetail, annaRow, options } from './testData';
import { stubModalDialog } from './testDialog';

jest.mock('../../../api/adminBookings');

const listMock = jest.mocked(fetchBookings);
const bookingMock = jest.mocked(fetchBooking);
const optionsMock = jest.mocked(fetchBookingOptions);
const createMock = jest.mocked(createAdminBooking);

const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';
const EXPIRED = 'La sessione è scaduta. Ricarica la pagina per accedere di nuovo.';
const UNCERTAIN =
  'Non sappiamo se la prenotazione è stata salvata. Premi di nuovo «Salva prenotazione»: non ne farà due.';
const SAVE = 'Salva prenotazione';
const BACK = '‹ Torna all’elenco';

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => userEvent.click(button(name));
const field = (label: string) => screen.getByLabelText(label);
const select = (label: string) => screen.getByRole('combobox', { name: label });
const choices = (label: string) => within(select(label)).getAllByRole('option').map((option) => option.textContent);
const heading = (name: string) => screen.getByRole('heading', { level: 2, name });
/** A line of the amounts under the people, as it is read. */
const amounts = () =>
  within(screen.getByRole('region', { name: 'Quante persone' }))
    .getAllByRole('paragraph')
    .map((line) => [...line.children].map((part) => part.textContent?.replace(/\s/g, ' ')).join(' | '));
const announced = () => screen.getAllByRole('status').map((region) => region.textContent).join(' ');

/** True when the page asks the browser to warn before leaving. */
const leavingIsStopped = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

async function openForm() {
  render(<BookingsPage />);
  await screen.findByRole('table', { name: 'Prenotazioni' });
  await press('+ Nuova prenotazione');
}

/** The school of 25 pupils with 2 adults, with the guide. */
async function fill({ email = '' } = {}) {
  await userEvent.selectOptions(select('Orario'), '10:00');
  await userEvent.selectOptions(select('Guida'), '7:it');
  await userEvent.type(field('Nome e cognome, o nome della scuola'), 'Scuola Esempio');
  await userEvent.type(field('Telefono'), '+39 000 0000000');
  if (email) {
    await userEvent.type(field('Email (facoltativa)'), email);
  }
  await userEvent.type(field('Scuole'), '25');
  await userEvent.type(field('Intero'), '2');
}

async function changeDay(day: string) {
  await act(async () => {
    fireEvent.change(field('Giorno'), { target: { value: day } });
  });
}

/** The detail of the booking just made, once it has been read. */
const detailOpened = () => screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' });

const sent = () => createMock.mock.calls.map(([request]) => request);

beforeEach(() => {
  // Only the date is faked.
  jest.useFakeTimers({
    now: new Date('2027-01-12T08:00:00Z'),
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'],
  });
  jest.resetAllMocks();
  stubModalDialog();
  listMock.mockResolvedValue({ status: 'ok', data: [annaRow] });
  optionsMock.mockResolvedValue({ status: 'ok', data: options });
  createMock.mockResolvedValue({ status: 'ok', id: 41, alreadyMade: false });
  bookingMock.mockResolvedValue({ status: 'ok', data: annaDetail });
});

afterEach(() => jest.useRealTimers());

describe('BookingForm', () => {
  it('opens in place of the list, on its day, with the focus on its title', async () => {
    await openForm();

    expect(heading('Nuova prenotazione')).toHaveFocus();
    expect(screen.queryByRole('table', { name: 'Prenotazioni' })).not.toBeInTheDocument();
    expect(field('Giorno')).toHaveValue('2027-01-12');
    expect(optionsMock).toHaveBeenCalledWith('2027-01-12');
    expect(screen.getByText('La prenotazione viene registrata come già pagata.')).toBeInTheDocument();
    expect(field('Email (facoltativa)')).toHaveAccessibleDescription(
      'Se la scrivi, il QR code parte per email. Altrimenti scarichi il PDF e lo dai tu.',
    );
  });

  it('proposes today when the day of the list has passed', async () => {
    render(<BookingsPage />);
    await press('Giorno precedente');

    await press('+ Nuova prenotazione');

    expect(field('Giorno')).toHaveValue('2027-01-12');
  });

  it('offers the times of the day and the guides of the time, without a guide already chosen', async () => {
    await openForm();
    expect(choices('Orario')).toEqual(['Scegli un orario', '10:00 · 46 posti', '11:30 · 50 posti']);
    expect(choices('Guida')).toEqual(['Senza guida']);

    await userEvent.selectOptions(select('Orario'), '10:00');

    expect(choices('Guida')).toEqual(['Senza guida', 'Maria Rossi · Italiano', 'Maria Rossi · Tedesco']);
    expect(select('Guida')).toHaveValue('');
  });

  it('shows the price of every tariff, the schools too, and the limits', async () => {
    await openForm();

    const rows = within(screen.getByRole('table', { name: 'Quante persone' })).getAllByRole('row').slice(1);
    expect(rows.map((row) => [...row.children].slice(0, 2).map((cell) => cell.textContent?.replace(/\s/g, ' ')))).toEqual([
      ['Intero', '7 €'],
      ['Ridotto', '5 €'],
      ['Ridotto ragazzi 7 - 17', '4 €'],
      ['Scuole', '3 €'],
      ['Bambini sotto i 7 anni', 'Gratis'],
      ['Persone con disabilità oltre il 74%, con accompagnatore', 'Gratis'],
    ]);
    // Without a guide one person is enough.
    expect(screen.getByText('Da 1 a 16 persone. Fuori da questi limiti chiederemo conferma.')).toBeInTheDocument();
    await userEvent.selectOptions(select('Orario'), '10:00');
    await userEvent.selectOptions(select('Guida'), '7:it');
    expect(screen.getByText('Da 2 a 16 persone. Fuori da questi limiti chiederemo conferma.')).toBeInTheDocument();
  });

  it('adds up tickets and guide', async () => {
    await openForm();
    await fill();

    expect(amounts()).toEqual(
      expect.arrayContaining([
        'Biglietti | 89 €',
        'Quota guida · 27 × 5 € | 135 €',
        'Totale, IVA inclusa · 27 persone | 224 €',
      ]),
    );

    await userEvent.selectOptions(select('Guida'), '');
    expect(screen.queryByText(/Quota guida/)).not.toBeInTheDocument();
    expect(amounts()).toContain('Totale, IVA inclusa · 27 persone | 89 €');
  });

  it('keeps people and contact on another day, and clears a time and a guide not there', async () => {
    await openForm();
    await fill();
    optionsMock.mockResolvedValue({ status: 'ok', data: { ...options, slots: [{ start: '10:00', guides: [], seatsLeft: 46 }] } });

    await changeDay('2027-01-13');

    expect(optionsMock).toHaveBeenLastCalledWith('2027-01-13');
    expect(select('Orario')).toHaveValue('10:00');
    expect(select('Guida')).toHaveValue('');
    expect(field('Scuole')).toHaveValue('25');
    expect(field('Telefono')).toHaveValue('+39 000 0000000');
  });

  it('says that the day has no time', async () => {
    optionsMock.mockResolvedValue({ status: 'ok', data: { ...options, slots: [] } });

    await openForm();

    expect(
      screen.getByText('Nessun orario: il museo è chiuso, oppure le visite di questo giorno sono già cominciate.'),
    ).toBeInTheDocument();
  });

  it('ignores a late answer for a day already left, and does not save while the day is read', async () => {
    let answerLate = () => {};
    await openForm();
    await fill();
    optionsMock.mockReturnValueOnce(
      new Promise((resolve) => {
        answerLate = () => resolve({ status: 'ok', data: { ...options, slots: [] } });
      }),
    );
    optionsMock.mockReturnValueOnce(new Promise(() => {}));

    await changeDay('2027-01-13');
    expect(announced()).toContain('Caricamento degli orari…');
    await press(SAVE);
    expect(createMock).not.toHaveBeenCalled();

    await changeDay('2027-01-14');
    await act(async () => answerLate());
    expect(announced()).toContain('Caricamento degli orari…');
    expect(screen.queryByText(/Nessun orario/)).not.toBeInTheDocument();
  });

  it('says that the times cannot be read, and reads them again when asked', async () => {
    optionsMock.mockResolvedValueOnce({ status: 'unavailable' });
    await openForm();
    expect(screen.getByRole('alert')).toHaveTextContent(UNAVAILABLE);

    await press('Riprova');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(choices('Orario')).toContain('10:00 · 46 posti');
  });

  it('shows only a message when the session is over', async () => {
    optionsMock.mockResolvedValue({ status: 'expired' });

    await openForm();

    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says what is missing next to the fields, with the focus on the first', async () => {
    await openForm();

    await press(SAVE);

    expect(createMock).not.toHaveBeenCalled();
    expect(select('Orario')).toHaveFocus();
    expect(select('Orario')).toHaveAccessibleDescription('Scegli un orario.');
    expect(field('Nome e cognome, o nome della scuola')).toHaveAccessibleDescription('Scrivi il nome.');
    expect(field('Telefono')).toHaveAccessibleDescription(
      'Scrivi un telefono: da 6 a 20 cifre e spazi, con un + facoltativo all’inizio.',
    );
    expect(field('Intero')).toHaveAccessibleDescription('Indica almeno una persona.');
    expect(field('Email (facoltativa)')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('refuses an email written badly', async () => {
    await openForm();
    await fill({ email: 'scuola' });

    await press(SAVE);

    expect(createMock).not.toHaveBeenCalled();
    expect(field('Email (facoltativa)')).toHaveFocus();
    expect(field('Email (facoltativa)')).toHaveAccessibleDescription(
      /Scrivi un indirizzo email valido, oppure lascia il campo vuoto\./,
    );
  });

  it('saves and opens the booking, saying that the QR code must be handed over', async () => {
    bookingMock.mockResolvedValue({
      status: 'ok',
      data: { ...annaDetail, day: '2027-01-13', contact: { ...annaDetail.contact, email: '' } },
    });
    await openForm();
    await changeDay('2027-01-13');
    await fill();

    await press(SAVE);

    expect(sent()).toEqual([
      {
        requestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
        day: '2027-01-13',
        start: '10:00',
        guideId: 7,
        language: 'it',
        participants: { school: 25, full: 2 },
        contact: { name: 'Scuola Esempio', email: '', phone: '+39 000 0000000' },
        total: 22400,
      },
    ]);
    expect(await detailOpened()).toHaveFocus();
    expect(bookingMock).toHaveBeenCalledWith(41);
    expect(announced()).toContain('Prenotazione salvata. Scarica il PDF con il QR code e dallo al gruppo.');
    expect(screen.getByRole('region', { name: 'Referente' })).toHaveTextContent('Non indicata');
    expect(leavingIsStopped()).toBe(false);

    await press(BACK);
    expect(listMock).toHaveBeenLastCalledWith('2027-01-13');
    expect(field('Giorno')).toHaveValue('2027-01-13');
  });

  it('says that the QR code leaves by email too, only just after saving', async () => {
    await openForm();
    await fill({ email: 'scuola@example.com' });

    await press(SAVE);
    await detailOpened();

    expect(announced()).toContain(
      'Prenotazione salvata. Il QR code parte anche per email. Può non arrivare: se serve, scarica il PDF.',
    );
    await press(BACK);
    await press('Apri la prenotazione di Anna Prova delle 10:00');
    expect(announced()).not.toContain('Prenotazione salvata.');
  });

  it('sends one request for a double click', async () => {
    createMock.mockReturnValue(new Promise(() => {}));
    await openForm();
    await fill();

    await userEvent.dblClick(button(SAVE));

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(button(SAVE)).toHaveAttribute('aria-disabled', 'true');
    await press(BACK);
    expect(heading('Nuova prenotazione')).toBeInTheDocument();
  });

  it('sends the same id again after an uncertain answer, and says when the changes are not in', async () => {
    createMock.mockResolvedValueOnce({ status: 'unknown' });
    createMock.mockResolvedValueOnce({ status: 'ok', id: 41, alreadyMade: true });
    await openForm();
    await fill();
    await press(SAVE);
    expect(screen.getByRole('alert')).toHaveTextContent(UNCERTAIN);

    await userEvent.type(field('Intero'), '3');
    await press(SAVE);

    await detailOpened();
    expect(sent()[1].requestId).toBe(sent()[0].requestId);
    expect(announced()).toContain('La prenotazione era già stata salvata: le modifiche fatte dopo non ci sono.');
  });

  it('asks before saving a group outside the limits, then sends the same request confirmed', async () => {
    createMock.mockResolvedValueOnce({ status: 'GROUP_SIZE_OUT_OF_LIMITS' });
    await openForm();
    await fill();
    await press(SAVE);
    expect(
      screen.getByRole('dialog', { name: 'Il gruppo è di 27 persone, fuori dai limiti impostati. Salvare lo stesso?' }),
    ).toBeInTheDocument();
    expect(createMock).toHaveBeenCalledTimes(1);

    await press('Sì');

    expect(await detailOpened()).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sent()[1]).toEqual({ ...sent()[0], confirmed: true });
  });

  it('saves nothing when the group is not confirmed', async () => {
    createMock.mockResolvedValue({ status: 'GROUP_SIZE_OUT_OF_LIMITS' });
    await openForm();
    await fill();
    await press(SAVE);

    await press('No');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(button(SAVE)).not.toHaveAttribute('aria-disabled', 'true');
    expect(field('Scuole')).toHaveValue('25');
  });

  it.each([
    ['SLOT_NOT_AVAILABLE', 'Orario', 'L’orario scelto non è più disponibile. Scegline un altro.', ''],
    ['GUIDE_NOT_AVAILABLE', 'Guida', 'La guida scelta non è più libera. Scegline un’altra o lascia «Senza guida».', '10:00'],
  ] as const)('after %s reads the day again and says it next to the field', async (status, label, message, start) => {
    createMock.mockResolvedValue({ status });
    await openForm();
    await fill();

    await press(SAVE);

    expect(optionsMock).toHaveBeenCalledTimes(2);
    expect(select('Orario')).toHaveValue(start);
    expect(select('Guida')).toHaveValue('');
    expect(select(label)).toHaveAccessibleDescription(message);
    expect(select(label)).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it('says the new total when the prices have changed', async () => {
    createMock.mockResolvedValue({ status: 'TOTAL_CHANGED' });
    await openForm();
    await fill();
    optionsMock.mockResolvedValue({
      status: 'ok',
      data: {
        ...options,
        tariffs: options.tariffs.map((tariff) => ({ ...tariff, guideFee: tariff.guideFee && 600 })),
      },
    });

    await press(SAVE);

    expect(screen.getByRole('alert').textContent?.replace(/\s/g, ' ')).toBe(
      'I prezzi sono cambiati: il totale ora è 251 €. Controllalo e salva di nuovo.',
    );
  });

  it('says that the server has refused the data', async () => {
    createMock.mockResolvedValue({ status: 'rejected' });
    await openForm();
    await fill();

    await press(SAVE);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Non è stato salvato niente: il server ha rifiutato i dati. Controlla i campi.',
    );
  });

  it('shows only a message when the session ends while saving', async () => {
    createMock.mockResolvedValue({ status: 'expired' });
    await openForm();
    await fill();

    await press(SAVE);

    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
  });

  it('asks before leaving a form with something written', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    await openForm();
    expect(leavingIsStopped()).toBe(false);
    await userEvent.type(field('Telefono'), '3');
    expect(leavingIsStopped()).toBe(true);

    await press(BACK);

    expect(confirm).toHaveBeenCalledWith('Ci sono modifiche non salvate. Tornare all’elenco e perderle?');
    expect(heading('Nuova prenotazione')).toBeInTheDocument();
    confirm.mockReturnValue(true);
    await press(BACK);
    expect(heading('Prenotazioni')).toHaveFocus();
    confirm.mockRestore();
  });

  it('goes back at once from a form not touched', async () => {
    const confirm = jest.spyOn(window, 'confirm');
    await openForm();

    await press(BACK);

    expect(confirm).not.toHaveBeenCalled();
    expect(heading('Prenotazioni')).toHaveFocus();
    confirm.mockRestore();
  });

  // The first save has an uncertain answer: the booking found by the second one is of the first day.
  it('goes back to the day of the booking read, not to the day last written', async () => {
    createMock.mockResolvedValueOnce({ status: 'unknown' });
    createMock.mockResolvedValueOnce({ status: 'ok', id: 41, alreadyMade: true });
    await openForm();
    await fill();
    await press(SAVE);
    await changeDay('2027-01-13');
    await press(SAVE);
    await detailOpened();

    await press(BACK);

    expect(listMock).toHaveBeenLastCalledWith('2027-01-12');
    expect(field('Giorno')).toHaveValue('2027-01-12');
  });

  it('goes back to the day booked when the booking cannot be read', async () => {
    bookingMock.mockResolvedValue({ status: 'unavailable' });
    await openForm();
    await changeDay('2027-01-13');
    await fill();
    await press(SAVE);
    await screen.findByRole('heading', { level: 2, name: 'Prenotazione' });

    await press(BACK);

    expect(listMock).toHaveBeenLastCalledWith('2027-01-13');
  });

  it('says that the booking is saved even when it cannot be read', async () => {
    bookingMock.mockResolvedValue({ status: 'unavailable' });
    await openForm();
    await fill();

    await press(SAVE);
    await screen.findByRole('heading', { level: 2, name: 'Prenotazione' });

    expect(announced().trim()).toBe('Prenotazione salvata.');
    expect(screen.getByRole('alert')).toHaveTextContent(UNAVAILABLE);
  });

  it('says that the changes are not in even when the booking cannot be read', async () => {
    createMock.mockResolvedValueOnce({ status: 'unknown' });
    createMock.mockResolvedValueOnce({ status: 'ok', id: 41, alreadyMade: true });
    bookingMock.mockResolvedValue({ status: 'not-found' });
    await openForm();
    await fill();
    await press(SAVE);
    await userEvent.type(field('Intero'), '3');

    await press(SAVE);
    await screen.findByRole('heading', { level: 2, name: 'Prenotazione' });

    expect(announced()).toContain('Prenotazione salvata.');
    expect(announced()).toContain('La prenotazione era già stata salvata: le modifiche fatte dopo non ci sono.');
  });
});

describe('BookingForm choices no longer offered', () => {
  const SLOT_LOST = 'L’orario scelto non è più disponibile. Scegline un altro.';
  const GUIDE_LOST = 'La guida scelta non è più libera. Scegline un’altra o lascia «Senza guida».';
  const slotsOf = (slots: typeof options.slots) =>
    optionsMock.mockResolvedValue({ status: 'ok', data: { ...options, slots } });
  const withoutGuides = [{ start: '10:00', guides: [], seatsLeft: 46 }];

  it('says that the time is gone, without moving the focus', async () => {
    await openForm();
    await fill();
    slotsOf([{ start: '11:30', guides: [], seatsLeft: 50 }]);
    field('Giorno').focus();

    await changeDay('2027-01-13');

    expect(select('Orario')).toHaveAccessibleDescription(SLOT_LOST);
    // The guide goes with its time: one message is enough.
    expect(select('Guida')).not.toHaveAccessibleDescription();
    expect(screen.getByRole('alert')).toHaveTextContent(SLOT_LOST);
    expect(field('Giorno')).toHaveFocus();

    await userEvent.selectOptions(select('Orario'), '11:30');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says that the guide is gone until a guide or a time is chosen again', async () => {
    await openForm();
    await fill();
    slotsOf(withoutGuides);
    await changeDay('2027-01-13');

    await userEvent.type(field('Intero'), '3');
    await changeDay('2027-01-14');

    expect(select('Guida')).toHaveAccessibleDescription(GUIDE_LOST);
    expect(select('Orario')).not.toHaveAccessibleDescription();
    await userEvent.selectOptions(select('Orario'), '');
    expect(screen.queryByText(GUIDE_LOST)).not.toBeInTheDocument();
  });

  it('stops saying that the guide is gone when one is chosen', async () => {
    await openForm();
    await fill();
    slotsOf([{ start: '10:00', guides: [options.slots[0].guides[1]], seatsLeft: 46 }]);
    await changeDay('2027-01-13');
    expect(select('Guida')).toHaveAccessibleDescription(GUIDE_LOST);

    await userEvent.selectOptions(select('Guida'), '7:de');

    expect(screen.queryByText(GUIDE_LOST)).not.toBeInTheDocument();
  });

  it('says it together with the new total', async () => {
    createMock.mockResolvedValue({ status: 'TOTAL_CHANGED' });
    await openForm();
    await fill();
    slotsOf(withoutGuides);

    await press(SAVE);

    expect(select('Guida')).toHaveAccessibleDescription(GUIDE_LOST);
    expect(screen.getByText(/I prezzi sono cambiati/)).toBeInTheDocument();
  });

  it('says nothing when nothing was chosen', async () => {
    await openForm();
    slotsOf([]);

    await changeDay('2027-01-13');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('BookingForm seats of a time', () => {
  const NO_SEATS =
    'In questo orario non c’è posto per tutto il gruppo. Scegline un altro, o alza prima la capienza in «Prezzi e limiti».';
  const SLOT_LOST = 'L’orario scelto non è più disponibile. Scegline un altro.';
  const readAgain = (seatsLeft: number) =>
    optionsMock.mockResolvedValue({
      status: 'ok',
      data: { ...options, slots: [{ ...options.slots[0], seatsLeft }, options.slots[1]] },
    });

  it('says the seats next to each time, and a full one cannot be chosen', async () => {
    readAgain(0);
    await openForm();

    expect(choices('Orario')).toEqual(['Scegli un orario', '10:00 · completo', '11:30 · 50 posti']);
    expect(within(select('Orario')).getByRole('option', { name: '10:00 · completo' })).toBeDisabled();
    expect(within(select('Orario')).getByRole('option', { name: '11:30 · 50 posti' })).toBeEnabled();
  });

  it('after a refusal says it next to the time, keeping everything, with the seats read again', async () => {
    createMock.mockResolvedValue({ status: 'NOT_ENOUGH_SEATS' });
    await openForm();
    await fill();
    readAgain(1);

    await press(SAVE);

    expect(optionsMock).toHaveBeenCalledTimes(2);
    expect(select('Orario')).toHaveValue('10:00');
    expect(select('Orario')).toHaveAccessibleDescription(NO_SEATS);
    expect(select('Orario')).toHaveFocus();
    expect(choices('Orario')).toContain('10:00 · 1 posto');
    expect(select('Guida')).toHaveValue('7:it');
    expect(field('Scuole')).toHaveValue('25');
    expect(field('Telefono')).toHaveValue('+39 000 0000000');

    await userEvent.selectOptions(select('Orario'), '11:30');
    expect(screen.queryByText(NO_SEATS)).not.toBeInTheDocument();
  });

  it('clears a time full after the refusal, and says why', async () => {
    createMock.mockResolvedValue({ status: 'NOT_ENOUGH_SEATS' });
    await openForm();
    await fill();
    readAgain(0);

    await press(SAVE);

    expect(select('Orario')).toHaveValue('');
    expect(select('Orario')).toHaveAccessibleDescription(NO_SEATS);
    expect(field('Scuole')).toHaveValue('25');
  });

  it('says that a time full on another day is gone', async () => {
    await openForm();
    await fill();
    readAgain(0);

    await changeDay('2027-01-13');

    expect(select('Orario')).toHaveValue('');
    expect(select('Orario')).toHaveAccessibleDescription(SLOT_LOST);
  });
});
