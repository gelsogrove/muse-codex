import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  changeAdminBooking,
  createAdminBooking,
  fetchBooking,
  fetchBookingOptions,
  fetchBookings,
  type BookingDetail,
  type BookingOptions,
} from '../../../api/adminBookings';
import { BookingsPage } from './BookingsPage';
import { annaDetail, annaRow, options } from './testData';
import { stubModalDialog } from './testDialog';

jest.mock('../../../api/adminBookings');

const bookingMock = jest.mocked(fetchBooking);
const optionsMock = jest.mocked(fetchBookingOptions);
const changeMock = jest.mocked(changeAdminBooking);

const EDIT = 'Modifica';
const SAVE = 'Salva modifiche';
const BACK = '‹ Torna alla prenotazione';
const SAVED =
  'Modifiche salvate. Il QR code resta valido. Se serve, scarica il PDF aggiornato e dallo al gruppo.';
const SLOT_LOST = 'L’orario scelto non è più disponibile. Scegline un altro.';
const GUIDE_LOST = 'La guida scelta non è più libera. Scegline un’altra o lascia «Senza guida».';

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => userEvent.click(button(name));
const field = (label: string) => screen.getByLabelText(label);
const select = (label: string) => screen.getByRole('combobox', { name: label });
const choices = (label: string) => within(select(label)).getAllByRole('option').map((option) => option.textContent);
const heading = (name: string) => screen.getByRole('heading', { level: 2, name });
const announced = () => screen.getAllByRole('status').map((region) => region.textContent).join(' ');
/** A line of the amounts under the people, as it is read. */
const amounts = () =>
  within(screen.getByRole('region', { name: 'Quante persone' }))
    .getAllByRole('paragraph')
    .map((line) => [...line.children].map((part) => part.textContent?.replace(/\s/g, ' ')).join(' | '));
const leavingIsStopped = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
const offer = (data: Partial<BookingOptions>) =>
  optionsMock.mockResolvedValue({ status: 'ok', data: { ...options, ...data } });

async function changeDay(day: string) {
  await act(async () => {
    fireEvent.change(field('Giorno'), { target: { value: day } });
  });
}

async function setPeople(label: string, count: string) {
  await userEvent.clear(field(label));
  await userEvent.type(field(label), count);
}

async function openBooking(detail: BookingDetail = annaDetail) {
  bookingMock.mockResolvedValue({ status: 'ok', data: detail });
  render(<BookingsPage />);
  await screen.findByRole('table', { name: 'Prenotazioni' });
  await press('Apri la prenotazione di Anna Prova delle 10:00');
  await screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' });
}

async function openForm(detail?: BookingDetail) {
  await openBooking(detail);
  await press(EDIT);
}

beforeEach(() => {
  // Only the date is faked.
  jest.useFakeTimers({
    now: new Date('2027-01-12T08:00:00Z'),
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'],
  });
  jest.resetAllMocks();
  stubModalDialog();
  jest.mocked(fetchBookings).mockResolvedValue({ status: 'ok', data: [annaRow] });
  offer({});
  changeMock.mockResolvedValue({ status: 'ok' });
});

afterEach(() => jest.useRealTimers());

describe('change of a booking', () => {
  it('is asked from the detail, between the PDF and the cancellation', async () => {
    await openBooking();

    const names = screen.getAllByRole('button').map((each) => each.textContent);
    expect(names.slice(-3)).toEqual(['Scarica il PDF con il QR code', EDIT, 'Cancella prenotazione']);
  });

  it('is not offered for a cancelled booking', async () => {
    await openBooking({ ...annaDetail, cancelled: true });

    expect(screen.queryByRole('button', { name: EDIT })).not.toBeInTheDocument();
  });

  it('opens the form already filled, with the focus on its title', async () => {
    await openForm();

    expect(heading('Modifica prenotazione')).toHaveFocus();
    expect(optionsMock).toHaveBeenCalledWith('2027-01-12', 41);
    expect(field('Giorno')).toHaveValue('2027-01-12');
    expect(select('Orario')).toHaveValue('10:00');
    expect(select('Guida')).toHaveValue('7:it');
    expect(field('Intero')).toHaveValue('3');
    expect(field('Ridotto')).toHaveValue('1');
    expect(field('Nome e cognome, o nome della scuola')).toHaveValue('Anna Prova');
    expect(field('Telefono')).toHaveValue('+39 000 0000000');
    expect(field('Email (facoltativa)')).toHaveValue('anna@example.com');
    expect(field('Email (facoltativa)')).not.toHaveAccessibleDescription();
    expect(
      screen.getByText(
        'La differenza non viene incassata né rimborsata. Non parte nessuna email: avvisa tu il gruppo. Il QR code resta lo stesso.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('La prenotazione viene registrata come già pagata.')).not.toBeInTheDocument();
    expect(leavingIsStopped()).toBe(false);
  });

  it('shows the previous total, the new one and the difference', async () => {
    await openForm();
    expect(amounts()).toEqual(
      expect.arrayContaining(['Totale precedente | 46 €', 'Nuovo totale, IVA inclusa | 46 €', 'Differenza | 0 €']),
    );

    await setPeople('Intero', '4');
    expect(amounts()).toEqual(expect.arrayContaining(['Nuovo totale, IVA inclusa | 58 €', 'Differenza | +12 €']));

    await userEvent.selectOptions(select('Guida'), '');
    expect(amounts()).toEqual(expect.arrayContaining(['Nuovo totale, IVA inclusa | 33 €', 'Differenza | −13 €']));
  });

  it('saves the whole booking and goes back to the detail, read again', async () => {
    await openForm();
    await userEvent.selectOptions(select('Orario'), '11:30');
    await setPeople('Intero', '4');
    bookingMock.mockResolvedValue({ status: 'ok', data: { ...annaDetail, start: '11:30' } });

    await press(SAVE);

    expect(changeMock.mock.calls).toEqual([
      [
        41,
        {
          day: '2027-01-12',
          start: '11:30',
          participants: { full: 4, reduced: 1 },
          contact: annaDetail.contact,
          total: 3300,
        },
      ],
    ]);
    expect(createAdminBooking).not.toHaveBeenCalled();
    expect(await screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' })).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Visita' })).toHaveTextContent('11:30');
    expect(announced()).toContain(SAVED);
    expect(leavingIsStopped()).toBe(false);

    await press('‹ Torna all’elenco');
    await screen.findByRole('table', { name: 'Prenotazioni' });
    await press('Apri la prenotazione di Anna Prova delle 10:00');
    await screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' });
    expect(announced()).not.toContain('Modifiche salvate.');
  });

  it('goes back to the list of the new day after the booking is moved', async () => {
    await openForm();
    await changeDay('2027-01-13');
    bookingMock.mockResolvedValue({ status: 'ok', data: { ...annaDetail, day: '2027-01-13' } });
    await press(SAVE);
    await screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' });

    await press('‹ Torna all’elenco');

    expect(fetchBookings).toHaveBeenLastCalledWith('2027-01-13');
    expect(field('Giorno')).toHaveValue('2027-01-13');
  });

  it('goes back to the new day also when the booking cannot be read again', async () => {
    await openForm();
    await changeDay('2027-01-13');
    bookingMock.mockResolvedValue({ status: 'unavailable' });
    await press(SAVE);
    await screen.findByRole('heading', { level: 2, name: 'Prenotazione' });

    await press('‹ Torna all’elenco');

    expect(fetchBookings).toHaveBeenLastCalledWith('2027-01-13');
  });

  it('sends one request for a double click', async () => {
    changeMock.mockReturnValue(new Promise(() => {}));
    await openForm();

    await userEvent.dblClick(button(SAVE));

    expect(changeMock).toHaveBeenCalledTimes(1);
    expect(button(SAVE)).toHaveAttribute('aria-disabled', 'true');
  });

  it('goes back at once from a form not touched', async () => {
    const confirm = jest.spyOn(window, 'confirm');
    await openForm();

    await press(BACK);

    expect(confirm).not.toHaveBeenCalled();
    expect(await screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' })).toHaveFocus();
    expect(announced()).not.toContain('Modifiche salvate.');
    confirm.mockRestore();
  });

  it('asks before losing the changes', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    await openForm();
    await userEvent.type(field('Telefono'), '1');
    expect(leavingIsStopped()).toBe(true);

    await press(BACK);

    expect(confirm).toHaveBeenCalledWith('Ci sono modifiche non salvate. Tornare alla prenotazione e perderle?');
    expect(heading('Modifica prenotazione')).toBeInTheDocument();
    confirm.mockRestore();
  });

  it('asks before saving a group outside the limits', async () => {
    changeMock.mockResolvedValueOnce({ status: 'GROUP_SIZE_OUT_OF_LIMITS' });
    await openForm();
    await press(SAVE);

    await press('Sì');

    expect(changeMock.mock.calls[1]).toEqual([41, { ...changeMock.mock.calls[0][1], confirmed: true }]);
  });

  it.each([
    ['unknown', 'Non sappiamo se le modifiche sono state salvate. Premi di nuovo «Salva modifiche».'],
    ['cancelled', 'Questa prenotazione è stata cancellata: non si può più modificare.'],
    ['not-found', 'Prenotazione non trovata.'],
    ['rejected', 'Non è stato salvato niente: il server ha rifiutato i dati. Controlla i campi.'],
  ] as const)('says why it is not saved after %s', async (status, message) => {
    changeMock.mockResolvedValue({ status });
    await openForm();

    await press(SAVE);

    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it('shows only a message when the session ends while saving', async () => {
    changeMock.mockResolvedValue({ status: 'expired' });
    await openForm();

    await press(SAVE);

    expect(screen.getByRole('alert')).toHaveTextContent('La sessione è scaduta.');
  });
});

describe('change of a booking no longer offered', () => {
  const past: BookingDetail = { ...annaDetail, day: '2027-01-05' };
  const taken = [{ start: '10:00', guides: [], seatsLeft: 46 }];

  it('saves a new telephone for a past visit, leaving time and guide', async () => {
    offer({ slots: [] });
    await openForm(past);

    expect(choices('Orario')).toEqual(['Scegli un orario', '10:00']);
    expect(select('Orario')).toHaveValue('10:00');
    expect(select('Guida')).toHaveValue('7:it');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await userEvent.type(field('Telefono'), '1');
    await press(SAVE);

    expect(changeMock).toHaveBeenCalledWith(41, {
      day: '2027-01-05',
      start: '10:00',
      guideId: 7,
      language: 'it',
      participants: { full: 3, reduced: 1 },
      contact: { ...annaDetail.contact, phone: '+39 000 00000001' },
      total: 4600,
    });
  });

  it('lets the time of the booking be chosen even when full', async () => {
    offer({ slots: [{ start: '10:00', guides: [], seatsLeft: 0 }] });
    await openForm();

    expect(select('Orario')).toHaveValue('10:00');
    expect(within(select('Orario')).getByRole('option', { name: '10:00 · completo' })).toBeEnabled();
  });

  it('asks for another guide when the people change', async () => {
    offer({ slots: taken });
    await openForm();
    expect(select('Guida')).toHaveValue('7:it');

    await setPeople('Intero', '4');

    expect(select('Guida')).toHaveValue('');
    expect(select('Guida')).toHaveAccessibleDescription(GUIDE_LOST);
    expect(choices('Guida')).toEqual(['Senza guida']);
    expect(select('Orario')).toHaveValue('10:00');
  });

  it('asks for another guide on another day, and offers it again on the day of the booking', async () => {
    offer({ slots: taken });
    await openForm();

    await changeDay('2027-01-13');

    expect(select('Orario')).toHaveValue('10:00');
    expect(select('Guida')).toHaveValue('');
    expect(select('Guida')).toHaveAccessibleDescription(GUIDE_LOST);
    expect(optionsMock).toHaveBeenLastCalledWith('2027-01-13', 41);

    await changeDay('2027-01-12');
    await userEvent.selectOptions(select('Guida'), '7:it');
    expect(screen.queryByText(GUIDE_LOST)).not.toBeInTheDocument();
  });

  it('moves a past visit to a day to come, choosing the time again', async () => {
    offer({ slots: [] });
    await openForm(past);
    offer({ slots: [options.slots[1]] });

    await changeDay('2027-01-13');

    expect(select('Orario')).toHaveValue('');
    expect(select('Orario')).toHaveAccessibleDescription(SLOT_LOST);
    await userEvent.selectOptions(select('Orario'), '11:30');
    await press(SAVE);
    expect(changeMock).toHaveBeenCalledWith(41, expect.objectContaining({ day: '2027-01-13', start: '11:30' }));
  });
});
