import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { cancelBooking, fetchBooking, fetchBookings, type CancelResult } from '../../../api/adminBookings';
import type { BookingRow } from '../../../api/adminBookings';
import { readPdf } from '../../../../../backend/src/shared/pdfTestReader';
import { saveFile } from '../../booking/saveFile';
import { BookingCard } from './BookingCard';
import { BookingsPage } from './BookingsPage';
import { annaDetail, annaRow, cancelledRow, paoloRow } from './testData';
import { stubModalDialog } from './testDialog';

jest.mock('../../../api/adminBookings');
jest.mock('../../booking/saveFile');

const listMock = jest.mocked(fetchBookings);
const bookingMock = jest.mocked(fetchBooking);
const saveFileMock = jest.mocked(saveFile);
const cancelMock = jest.mocked(cancelBooking);

const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';
const EXPIRED = 'La sessione è scaduta. Ricarica la pagina per accedere di nuovo.';
const LOADING = 'Caricamento delle prenotazioni…';
const EMPTY = 'Nessuna prenotazione per questo giorno.';
const PDF = 'Scarica il PDF con il QR code';
const CANCEL = 'Cancella prenotazione';
const QUESTION = 'Cancellare la prenotazione di Anna Prova? Non si può annullare.';

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => userEvent.click(button(name));
const dayField = () => screen.getByLabelText('Giorno');
const status = () => screen.getByRole('status');
const heading = (name: string) => screen.getByRole('heading', { level: 2, name });
const table = (name: string) => screen.getByRole('table', { name });
const rowsOf = (name: string) => within(table(name)).getAllByRole('row').slice(1);
const texts = (row: HTMLElement) => [...row.children].map((cell) => cell.textContent?.replace(/\s/g, ' '));
/** The names and values of a box of the detail. */
const details = (name: string) =>
  within(screen.getByRole('region', { name }))
    .getAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);

async function openList() {
  render(<BookingsPage />);
  await screen.findByRole('table', { name: 'Prenotazioni' });
}

async function openBooking() {
  await openList();
  await press('Apri la prenotazione di Anna Prova delle 10:00');
  await screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' });
}

beforeEach(() => {
  // Only the date is faked. Past midnight in Rossano, not yet in UTC.
  jest.useFakeTimers({
    now: new Date('2027-01-11T23:30:00Z'),
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'],
  });
  jest.resetAllMocks();
  listMock.mockResolvedValue({ status: 'ok', data: [annaRow, paoloRow] });
  bookingMock.mockResolvedValue({ status: 'ok', data: annaDetail });
  cancelMock.mockResolvedValue('ok');
  stubModalDialog();
});

afterEach(() => jest.useRealTimers());

describe('BookingsPage list', () => {
  it('opens on today at the museum, without moving the focus', async () => {
    await openList();

    expect(listMock).toHaveBeenCalledWith('2027-01-12');
    expect(dayField()).toHaveValue('2027-01-12');
    expect(heading('Prenotazioni')).not.toHaveFocus();
    expect(status()).toHaveTextContent('Martedì 12 gennaio 2027 · 2 prenotazioni, 6 persone');
  });

  it('shows the people of each start and a row for each booking', async () => {
    await openList();

    const starts = within(screen.getByRole('list', { name: 'Persone per orario' })).getAllByRole('listitem');
    expect(starts.map((item) => [...item.children].map((part) => part.textContent))).toEqual([
      ['Ore 10:00', '4 persone'],
      ['Ore 11:30', '2 persone'],
    ]);
    const [anna, paolo] = rowsOf('Prenotazioni');
    expect(texts(anna)).toEqual(['10:00', 'Anna Prova', '4', 'Maria Rossi · Italiano', '46 €', 'da fare', 'Apri']);
    expect(texts(paolo)).toEqual(['11:30', 'Paolo Esempio', '2', 'Senza guida', '14 €', 'da fare', 'Apri']);
  });

  it('says that the day has no booking', async () => {
    listMock.mockResolvedValue({ status: 'ok', data: [] });

    render(<BookingsPage />);

    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
    expect(status()).toHaveTextContent('Martedì 12 gennaio 2027');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it.each([
    ['Giorno successivo', '2027-01-13'],
    ['Giorno precedente', '2027-01-11'],
  ])('moves with «%s», without the rows of the day before', async (name, day) => {
    await openList();
    listMock.mockReturnValue(new Promise(() => {}));

    await press(name);

    expect(listMock).toHaveBeenLastCalledWith(day);
    expect(dayField()).toHaveValue(day);
    expect(status()).toHaveTextContent(LOADING);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('goes back to today with «Oggi»', async () => {
    await openList();
    await press('Giorno successivo');

    await press('Oggi');

    expect(listMock).toHaveBeenLastCalledWith('2027-01-12');
    expect(dayField()).toHaveValue('2027-01-12');
  });

  it('reads the day written in the field only once its year is whole', async () => {
    await openList();

    fireEvent.change(dayField(), { target: { value: '0002-03-05' } });
    expect(dayField()).toHaveValue('0002-03-05');
    fireEvent.change(dayField(), { target: { value: '' } });
    expect(listMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.change(dayField(), { target: { value: '2027-03-05' } });
    });
    expect(listMock).toHaveBeenLastCalledWith('2027-03-05');
    expect(status()).toHaveTextContent('Venerdì 5 marzo 2027');
  });

  it('shows the day of the list again when the field is left incomplete', async () => {
    await openList();

    fireEvent.change(dayField(), { target: { value: '' } });
    fireEvent.blur(dayField());

    expect(dayField()).toHaveValue('2027-01-12');
  });

  it('ignores a late answer for a day already left', async () => {
    let answerLate = () => {};
    await openList();
    listMock.mockReturnValueOnce(
      new Promise((resolve) => {
        answerLate = () => resolve({ status: 'ok', data: [annaRow] });
      }),
    );
    listMock.mockResolvedValue({ status: 'ok', data: [paoloRow] });
    await press('Giorno successivo');
    await press('Giorno successivo');

    await act(async () => answerLate());

    expect(status()).toHaveTextContent('Giovedì 14 gennaio 2027 · 1 prenotazione, 2 persone');
    expect(rowsOf('Prenotazioni')).toHaveLength(1);
    expect(table('Prenotazioni')).toHaveTextContent('Paolo Esempio');
  });

  it('says that the service is unavailable and reads again with «Oggi»', async () => {
    listMock.mockResolvedValueOnce({ status: 'unavailable' });
    render(<BookingsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(UNAVAILABLE);
    expect(status()).toBeEmptyDOMElement();

    await press('Oggi');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(table('Prenotazioni')).toBeInTheDocument();
  });

  it('shows only a message when the session is over', async () => {
    listMock.mockResolvedValue({ status: 'expired' });

    render(<BookingsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('tells apart the buttons of two bookings of the same person', async () => {
    listMock.mockResolvedValue({ status: 'ok', data: [annaRow, { ...annaRow, id: 43, start: '11:30' }] });

    await openList();

    expect(button('Apri la prenotazione di Anna Prova delle 10:00')).toBeInTheDocument();
    expect(button('Apri la prenotazione di Anna Prova delle 11:30')).toBeInTheDocument();
  });
});

describe('BookingsPage entrance column', () => {
  const entranceCells = () => rowsOf('Prenotazioni').map((row) => texts(row)[5]);

  it('has its own heading, after the total', async () => {
    await openList();

    const headings = within(table('Prenotazioni')).getAllByRole('columnheader');
    expect(headings.map((cell) => cell.textContent)).toEqual(['Ora', 'Referente', 'Persone', 'Guida', 'Totale', 'Ingresso', '']);
  });

  it.each<[string, Partial<BookingRow>, string]>([
    ['not in yet', {}, 'da fare'],
    ['already in', { entered: true }, 'entrato'],
    ['cancelled before getting in', { cancelled: true }, '—'],
    ['cancelled after getting in', { cancelled: true, entered: true }, 'entrato'],
  ])('says of a group %s: %s', async (_case, state, text) => {
    listMock.mockResolvedValue({ status: 'ok', data: [{ ...annaRow, ...state }] });

    await openList();

    expect(entranceCells()).toEqual([text]);
  });

  it('keeps «da fare» for a group never arrived on a day already past', async () => {
    await openList();

    await press('Giorno precedente');

    expect(entranceCells()).toEqual(['da fare', 'da fare']);
  });
});

describe('BookingsPage detail', () => {
  it('opens in place of the list, with the focus on its title', async () => {
    await openBooking();

    expect(bookingMock).toHaveBeenCalledWith(41);
    expect(heading('Prenotazione di Anna Prova')).toHaveFocus();
    expect(screen.queryByRole('table', { name: 'Prenotazioni' })).not.toBeInTheDocument();
  });

  it('shows the visit and the contact', async () => {
    await openBooking();

    expect(details('Visita')).toEqual([
      ['Giorno', 'Martedì 12 gennaio 2027'],
      ['Ora', '10:00'],
      ['Persone', '4'],
      ['Guida', 'Maria Rossi · Italiano'],
      ['Codice', '7K3M-9QXT-2BFW'],
    ]);
    expect(details('Referente')).toEqual([
      ['Nome', 'Anna Prova'],
      ['Telefono', '+39 000 0000000'],
      ['Email', 'anna@example.com'],
    ]);
  });

  it('shows what was paid, line by line, and when', async () => {
    await openBooking();

    expect(rowsOf('Pagamento').map(texts)).toEqual([
      ['Intero', '3', '7 €', '21 €'],
      ['Ridotto', '1', '5 €', '5 €'],
      ['Quota guida', '4', '5 €', '20 €'],
      ['Totale, IVA inclusa', '46 €'],
    ]);
    const payment = within(screen.getByRole('region', { name: 'Pagamento' }));
    expect(payment.getByText('pagato')).toBeInTheDocument();
    expect(payment.getByText('Pagato il 26 dicembre 2026')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/fattura/i);
  });

  it('shows a booking without guide and date of payment', async () => {
    bookingMock.mockResolvedValue({
      status: 'ok',
      data: {
        ...annaDetail,
        guide: null,
        language: null,
        payment: { ...annaDetail.payment, paidOn: null, guideFee: null, total: 2600 },
      },
    });

    await openBooking();

    expect(details('Visita')).toContainEqual(['Guida', 'Senza guida']);
    expect(table('Pagamento')).not.toHaveTextContent('Quota guida');
    expect(screen.getByText('Data del pagamento non registrata')).toBeInTheDocument();
  });

  it('downloads the PDF in Italian, with only the first name of the guide', async () => {
    await openBooking();

    await press('Scarica il PDF con il QR code');

    expect(saveFileMock).toHaveBeenCalledWith('museo-codex-2027-01-12-41.pdf', expect.any(Uint8Array));
    const written = readPdf(saveFileMock.mock.calls[0][1]).texts.join('\n');
    expect(written).toContain('Prenotazione confermata');
    expect(written).toContain('7K3M-9QXT-2BFW');
    expect(written).toContain('Maria (Italiano)');
    expect(written).not.toMatch(/Rossi|Anna Prova|anna@example.com|€/);
    expect(status()).toHaveTextContent('PDF scaricato.');
    expect(button('Scarica il PDF con il QR code')).toHaveFocus();
  });

  it('says when the PDF cannot be created', async () => {
    saveFileMock.mockImplementation(() => {
      throw new Error('not supported');
    });
    await openBooking();

    await press('Scarica il PDF con il QR code');

    expect(screen.getByRole('alert')).toHaveTextContent('Non è stato possibile creare il PDF. Riprova.');
    expect(status()).toBeEmptyDOMElement();
  });

  it('goes back to the same day, read again, with the focus on the title', async () => {
    await openList();
    await press('Giorno successivo');
    await press('Apri la prenotazione di Anna Prova delle 10:00');

    await press('‹ Torna all’elenco');

    expect(listMock).toHaveBeenCalledTimes(3);
    expect(listMock).toHaveBeenLastCalledWith('2027-01-13');
    expect(dayField()).toHaveValue('2027-01-13');
    expect(heading('Prenotazioni')).toHaveFocus();
  });

  it('says that it is loading and offers the way back', async () => {
    bookingMock.mockReturnValue(new Promise(() => {}));
    await openList();

    await press('Apri la prenotazione di Anna Prova delle 10:00');

    expect(status()).toHaveTextContent('Caricamento della prenotazione…');
    expect(button('‹ Torna all’elenco')).toBeInTheDocument();
  });

  it.each([
    ['not-found', 'Prenotazione non trovata.'],
    ['unavailable', UNAVAILABLE],
  ] as const)('says that the booking is %s, with the way back', async (result, message) => {
    bookingMock.mockResolvedValue({ status: result });
    await openList();

    await press('Apri la prenotazione di Anna Prova delle 10:00');

    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(heading('Prenotazione')).toHaveFocus();
    expect(button('‹ Torna all’elenco')).toBeInTheDocument();
  });

  it('shows only a message when the session is over', async () => {
    bookingMock.mockResolvedValue({ status: 'expired' });
    await openList();

    await press('Apri la prenotazione di Anna Prova delle 10:00');

    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('BookingsPage cancelled bookings', () => {
  it('keeps the row in the list, marked and out of the counts', async () => {
    listMock.mockResolvedValue({ status: 'ok', data: [annaRow, cancelledRow] });

    await openList();

    const [, cancelled] = rowsOf('Prenotazioni');
    expect(texts(cancelled)).toEqual(['11:30', 'Paolo Esempio Cancellata', '2', 'Senza guida', '14 €', '—', 'Apri']);
    expect(button('Apri la prenotazione cancellata di Paolo Esempio delle 11:30')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Martedì 12 gennaio 2027 · 1 prenotazione, 4 persone');
    expect(within(screen.getByRole('list', { name: 'Persone per orario' })).getAllByRole('listitem')).toHaveLength(1);
  });

  it('shows no people per time when every booking is cancelled', async () => {
    listMock.mockResolvedValue({ status: 'ok', data: [cancelledRow] });

    await openList();

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByText(EMPTY)).not.toBeInTheDocument();
    expect(rowsOf('Prenotazioni')).toHaveLength(1);
  });

  it('shows the detail with the payment, without PDF nor cancellation', async () => {
    bookingMock.mockResolvedValue({ status: 'ok', data: { ...annaDetail, cancelled: true } });

    await openBooking();

    expect(screen.getByText('Cancellata')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Pagamento' })).toHaveTextContent('pagato');
    expect(screen.queryByRole('button', { name: PDF })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: CANCEL })).not.toBeInTheDocument();
  });
});

describe('BookingsPage cancellation', () => {
  async function confirmCancellation() {
    await press(CANCEL);
    await press('Sì');
  }

  it('asks before cancelling, with the focus on «No»', async () => {
    await openBooking();

    await press(CANCEL);

    expect(screen.getByRole('dialog', { name: QUESTION })).toBeInTheDocument();
    expect(button('No')).toHaveFocus();
    await press('No');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cancelMock).not.toHaveBeenCalled();
  });

  it('cancels, says that no email is sent and shows the booking as cancelled', async () => {
    await openBooking();

    await confirmCancellation();

    expect(cancelMock).toHaveBeenCalledWith(41);
    expect(status()).toHaveTextContent('Prenotazione cancellata. Avvisa tu il gruppo: non parte nessuna email.');
    expect(screen.getByText('Cancellata')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: PDF })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: CANCEL })).not.toBeInTheDocument();
    expect(heading('Prenotazione di Anna Prova')).toHaveFocus();
  });

  it('sends one request for a double click on «Sì»', async () => {
    cancelMock.mockReturnValue(new Promise(() => {}));
    await openBooking();
    await press(CANCEL);

    await userEvent.dblClick(button('Sì'));

    expect(cancelMock).toHaveBeenCalledTimes(1);
  });

  it('asks nothing again, and does not leave, while cancelling', async () => {
    cancelMock.mockReturnValue(new Promise(() => {}));
    await openBooking();
    await confirmCancellation();

    await press(CANCEL);
    await press('‹ Torna all’elenco');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button(CANCEL)).toHaveAttribute('aria-disabled', 'true');
    expect(heading('Prenotazione di Anna Prova')).toBeInTheDocument();
  });

  it.each<[CancelResult, string]>([
    ['unavailable', 'Non sappiamo se la prenotazione è stata cancellata. Riprova.'],
    ['started', 'La visita è già cominciata: non si può più cancellare.'],
    ['not-found', 'Prenotazione non trovata.'],
  ])('says why after the answer %s', async (result, message) => {
    cancelMock.mockResolvedValue(result);
    await openBooking();

    await confirmCancellation();

    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByText('Cancellata')).not.toBeInTheDocument();
    expect(button(CANCEL)).toHaveAttribute('aria-disabled', 'false');
  });

  const UNKNOWN = 'Non sappiamo se la prenotazione è stata cancellata. Riprova.';

  /** The cancellation has no known outcome, then the booking is read again. */
  async function cancelAndReadAgain(answer: Awaited<ReturnType<typeof fetchBooking>>) {
    cancelMock.mockResolvedValue('unavailable');
    await openBooking();
    bookingMock.mockResolvedValue(answer);
    await confirmCancellation();
    expect(bookingMock).toHaveBeenCalledTimes(2);
  }

  it('shows the booking as cancelled when it was, despite the unknown outcome', async () => {
    await cancelAndReadAgain({ status: 'ok', data: { ...annaDetail, cancelled: true } });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(status()).toHaveTextContent('Prenotazione cancellata. Avvisa tu il gruppo: non parte nessuna email.');
    expect(screen.getByText('Cancellata')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: PDF })).not.toBeInTheDocument();
    expect(heading('Prenotazione di Anna Prova')).toHaveFocus();
  });

  it.each<[string, Awaited<ReturnType<typeof fetchBooking>>]>([
    ['still confirmed', { status: 'ok', data: annaDetail }],
    ['not readable', { status: 'unavailable' }],
  ])('keeps the unknown outcome when the booking is %s', async (_case, answer) => {
    await cancelAndReadAgain(answer);

    expect(screen.getByRole('alert')).toHaveTextContent(UNKNOWN);
    expect(screen.queryByText('Cancellata')).not.toBeInTheDocument();
    expect(button(PDF)).toBeInTheDocument();
    expect(button(CANCEL)).toHaveAttribute('aria-disabled', 'false');
  });

  it('shows only a message when the session ends while reading again', async () => {
    await cancelAndReadAgain({ status: 'expired' });

    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('can be tried again after an unknown outcome', async () => {
    cancelMock.mockResolvedValueOnce('unavailable');
    await openBooking();
    await confirmCancellation();

    await confirmCancellation();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Cancellata')).toBeInTheDocument();
  });

  it('shows only a message when the session is over', async () => {
    cancelMock.mockResolvedValue('expired');
    await openBooking();

    await confirmCancellation();

    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('no longer says that the booking just made was saved', async () => {
    render(<BookingCard id={41} saved={{ changesLost: false }} onBack={() => {}} onExpired={() => {}} />);
    await screen.findByRole('heading', { level: 2, name: 'Prenotazione di Anna Prova' });
    expect(screen.getByText(/Prenotazione salvata/)).toBeInTheDocument();

    await confirmCancellation();

    expect(screen.queryByText(/Prenotazione salvata/)).not.toBeInTheDocument();
  });

  it('is not offered for a visit of a day already past', async () => {
    bookingMock.mockResolvedValue({ status: 'ok', data: { ...annaDetail, day: '2027-01-11' } });

    await openBooking();

    expect(screen.queryByRole('button', { name: CANCEL })).not.toBeInTheDocument();
    expect(button(PDF)).toBeInTheDocument();
  });
});
