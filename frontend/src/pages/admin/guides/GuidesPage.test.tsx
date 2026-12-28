import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fetchCalendarSettings } from '../../../api/calendar';
import { createGuide, fetchGuides, setGuideActive, updateGuide, type WriteResult } from '../../../api/guides';
import { stubModalDialog } from '../bookings/testDialog';
import { winter } from '../calendar/testData';
import { GuidesPage } from './GuidesPage';
import { anna, maria } from './testData';

jest.mock('../../../api/calendar');
jest.mock('../../../api/guides');

const calendarMock = jest.mocked(fetchCalendarSettings);
const guidesMock = jest.mocked(fetchGuides);
const createMock = jest.mocked(createGuide);
const updateMock = jest.mocked(updateGuide);
const activeMock = jest.mocked(setGuideActive);

const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';
const EXPIRED = 'La sessione è scaduta. Ricarica la pagina per accedere di nuovo.';
const summer = { ...winter, name: 'Estate', slotStarts: ['16:00', '10:00', '17:30'] };

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => userEvent.click(button(name));
const field = (label: string) => screen.getByLabelText(label);
const box = (name: string) => screen.getByRole('checkbox', { name });
const heading = (name: string) => screen.getByRole('heading', { level: 2, name });
const queryHeading = (name: string) => screen.queryByRole('heading', { level: 2, name });

/** True when the page asks the browser to warn before leaving. */
const leavingIsStopped = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

async function openList() {
  render(<GuidesPage />);
  await screen.findByRole('heading', { level: 2, name: 'Guide' });
}

async function openGuide(name = 'Maria Rossi') {
  await openList();
  await press(`Modifica ${name}`);
}

async function openNewGuide() {
  await openList();
  await press('+ Nuova guida');
}

async function fillNewGuide() {
  await userEvent.type(field('Nome'), ' Luca ');
  await userEvent.type(field('Cognome'), 'Toscano');
  await userEvent.click(box('Francese'));
}

beforeEach(() => {
  jest.resetAllMocks();
  calendarMock.mockResolvedValue({ status: 'ok', data: { periods: [winter, summer], specialClosures: [] } });
  guidesMock.mockResolvedValue({ status: 'ok', data: [maria, anna] });
  createMock.mockResolvedValue('ok');
  updateMock.mockResolvedValue('ok');
  activeMock.mockResolvedValue('ok');
});

afterEach(() => jest.restoreAllMocks());

describe('GuidesPage list', () => {
  it('says that it is loading', () => {
    guidesMock.mockReturnValue(new Promise(() => {}));

    render(<GuidesPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Caricamento');
  });

  it('shows a row for each guide, in the order of the server', async () => {
    await openList();

    const [, first, second] = screen.getAllByRole('row');
    expect(first).toHaveTextContent('Maria Rossi');
    expect(first).toHaveTextContent('333 1234567');
    expect(first).toHaveTextContent('maria@example.com');
    expect(first).toHaveTextContent(/IT.*Italiano.*DE.*Tedesco/);
    expect(within(first).getByText('attiva')).toBeInTheDocument();
    expect(second).toHaveTextContent('Anna Pugliese');
    expect(within(second).getByText('disattivata')).toBeInTheDocument();
    expect(within(second).getAllByRole('cell').slice(0, 2).map((cell) => cell.textContent)).toEqual(['-', '-']);
  });

  it('says that there are no guides and still offers a new one', async () => {
    guidesMock.mockResolvedValue({ status: 'ok', data: [] });

    await openList();

    expect(screen.getByText('Nessuna guida.')).toBeInTheDocument();
    expect(button('+ Nuova guida')).toBeInTheDocument();
  });

  it.each([
    ['unavailable', UNAVAILABLE],
    ['expired', EXPIRED],
  ] as const)('shows only a message when the guides are %s', async (status, message) => {
    guidesMock.mockResolvedValue({ status });

    render(<GuidesPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('Nessuna guida.')).not.toBeInTheDocument();
  });

  it('is unavailable without the calendar', async () => {
    calendarMock.mockResolvedValue({ status: 'unavailable' });

    render(<GuidesPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(UNAVAILABLE);
  });
});

describe('GuideForm', () => {
  it('opens the card of a guide with its data, and moves the focus to its title', async () => {
    await openGuide();

    expect(heading('Modifica guida · Maria Rossi')).toHaveFocus();
    expect(field('Nome')).toHaveValue('Maria');
    expect(field('Cognome')).toHaveValue('Rossi');
    expect(field('Telefono')).toHaveValue('333 1234567');
    expect(field('Email')).toHaveValue('maria@example.com');
    expect(box('Italiano')).toBeChecked();
    expect(box('Tedesco')).toBeChecked();
    expect(box('Inglese')).not.toBeChecked();
    expect(screen.getByText('attiva')).toBeInTheDocument();
  });

  it.each(['Nome', 'Cognome', 'Telefono', 'Email'])(
    'does not let the browser fill %s with the data of the administrator',
    async (label) => {
      await openNewGuide();

      expect(field(label)).toHaveAttribute('autocomplete', 'off');
    },
  );

  it('shows every start and every day, ticked where the guide is available', async () => {
    await openGuide();

    const table = within(screen.getByRole('table', { name: 'Disponibilità della settimana' }));
    expect(table.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      '10:00',
      '11:30',
      '15:00',
      '16:00',
      '17:30',
    ]);
    expect(table.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Orario',
      'Lun',
      'Mar',
      'Mer',
      'Gio',
      'Ven',
      'Sab',
      'Dom',
    ]);
    expect(box('martedì 10:00')).toBeChecked();
    expect(box('lunedì 10:00')).not.toBeChecked();
  });

  it('ticks a box from the keyboard', async () => {
    await openGuide();

    box('lunedì 10:00').focus();
    await userEvent.keyboard(' ');

    expect(box('lunedì 10:00')).toBeChecked();
  });

  it('opens the absences in order of date', async () => {
    await openGuide();

    expect(screen.getAllByLabelText('Dal').map((input) => (input as HTMLInputElement).value)).toEqual([
      '2027-01-12',
      '2027-08-01',
    ]);
  });

  it('saves the changes, without losing the start not shown, and goes back to the list', async () => {
    await openGuide();

    await userEvent.click(box('Inglese'));
    await userEvent.click(box('lunedì 16:00'));
    await press("Togli l'assenza 1");
    await press('Salva modifiche');

    expect(updateMock).toHaveBeenCalledWith(1, {
      firstName: 'Maria',
      lastName: 'Rossi',
      phone: '333 1234567',
      email: 'maria@example.com',
      languages: ['it', 'en', 'de'],
      availability: [
        { weekday: 1, start: '16:00' },
        { weekday: 2, start: '10:00' },
        { weekday: 3, start: '14:45' },
      ],
      absences: [{ from: '2027-08-01', to: '2027-08-14' }],
    });
    expect(screen.getByRole('status')).toHaveTextContent('Modifiche salvate.');
    expect(heading('Guide')).toHaveFocus();
    expect(guidesMock).toHaveBeenCalledTimes(2);
  });

  it('creates a guide with the names trimmed, and has no state button', async () => {
    await openNewGuide();

    expect(heading('Nuova guida')).toHaveFocus();
    expect(screen.queryByRole('button', { name: /attiva guida/i })).not.toBeInTheDocument();
    await fillNewGuide();
    await press('+ Aggiungi assenza');
    fireEvent.change(field('Dal'), { target: { value: '2027-03-01' } });
    expect(field('Al')).toHaveAttribute('min', '2027-03-01');
    fireEvent.change(field('Al'), { target: { value: '2027-03-05' } });
    await press('Salva modifiche');

    expect(createMock).toHaveBeenCalledWith({
      firstName: 'Luca',
      lastName: 'Toscano',
      phone: '',
      email: '',
      languages: ['fr'],
      availability: [],
      absences: [{ from: '2027-03-01', to: '2027-03-05' }],
    });
    expect(screen.getByRole('status')).toHaveTextContent('Guida creata.');
  });

  it.each([
    ['Cognome', '   '],
    ['Telefono', '12ab'],
    ['Email', 'mario'],
  ])('does not send an invalid %s', async (label, value) => {
    await openNewGuide();
    await fillNewGuide();

    await userEvent.clear(field(label));
    await userEvent.type(field(label), value);
    await press('Salva modifiche');

    expect(field(label)).toBeInvalid();
    expect(createMock).not.toHaveBeenCalled();
  });

  it('asks for at least one language, next to the boxes, and moves the focus there', async () => {
    await openGuide('Anna Pugliese');

    await userEvent.click(box('Italiano'));
    await press('Salva modifiche');

    expect(screen.getByRole('alert')).toHaveTextContent('Scegli almeno una lingua.');
    expect(box('Italiano')).toHaveFocus();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it.each<[WriteResult, string]>([
    ['rejected', 'Non è stato salvato niente'],
    ['unconfirmed', 'Salvataggio non confermato'],
  ])('keeps the values and the warning when the save is %s', async (result, message) => {
    updateMock.mockResolvedValue(result);
    await openGuide();

    await userEvent.type(field('Nome'), ' Grazia');
    await press('Salva modifiche');

    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('alert')).not.toHaveTextContent('già stata creata');
    expect(field('Nome')).toHaveValue('Maria Grazia');
    expect(leavingIsStopped()).toBe(true);
  });

  it('warns that a new guide not confirmed may already exist', async () => {
    createMock.mockResolvedValue('unconfirmed');
    await openNewGuide();

    await fillNewGuide();
    await press('Salva modifiche');

    expect(screen.getByRole('alert')).toHaveTextContent('potrebbe essere già stata creata');
  });

  it('asks to log in again when the session ends while saving', async () => {
    updateMock.mockResolvedValue('expired');
    await openGuide();

    await press('Salva modifiche');

    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
  });

  it('cannot be changed or sent again while saving, and keeps the focus', async () => {
    let answer!: (result: WriteResult) => void;
    updateMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await openGuide();

    await press('Salva modifiche');
    await press('Salva modifiche');
    await userEvent.click(box('Inglese'));
    await userEvent.type(field('Nome'), 'x');
    await press('‹ Torna all’elenco');

    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(box('Inglese')).not.toBeChecked();
    expect(field('Nome')).toHaveValue('Maria');
    expect(queryHeading('Guide')).not.toBeInTheDocument();
    button('Salva modifiche').focus();
    expect(button('Salva modifiche')).toHaveAttribute('aria-disabled', 'true');
    await act(async () => answer('rejected'));
    expect(button('Salva modifiche')).toHaveFocus();
  });
});

describe('leaving the card', () => {
  it('goes back without a question when nothing changed', async () => {
    const confirm = jest.spyOn(window, 'confirm');
    await openGuide();

    expect(leavingIsStopped()).toBe(false);
    await press('‹ Torna all’elenco');

    expect(confirm).not.toHaveBeenCalled();
    expect(heading('Guide')).toHaveFocus();
  });

  it('asks before losing the changes, and stays if told so', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    await openGuide();

    await userEvent.type(field('Nome'), ' Grazia');
    expect(leavingIsStopped()).toBe(true);
    await press('‹ Torna all’elenco');
    expect(field('Nome')).toHaveValue('Maria Grazia');

    confirm.mockReturnValue(true);
    await press('‹ Torna all’elenco');
    expect(heading('Guide')).toBeInTheDocument();
    expect(leavingIsStopped()).toBe(false);
  });
});

describe('state of a guide', () => {
  it('deactivates and reactivates at once, keeping the changes not saved', async () => {
    const confirm = jest.spyOn(window, 'confirm');
    await openGuide();
    await userEvent.type(field('Nome'), ' Grazia');

    await press('Disattiva guida');

    expect(activeMock).toHaveBeenLastCalledWith(1, false);
    expect(screen.getByText('disattivata')).toBeInTheDocument();
    expect(field('Nome')).toHaveValue('Maria Grazia');
    await press('Riattiva guida');
    expect(activeMock).toHaveBeenLastCalledWith(1, true);
    expect(button('Disattiva guida')).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('reads the true state when the change is not confirmed', async () => {
    activeMock.mockResolvedValue('unconfirmed');
    await openGuide();
    guidesMock.mockResolvedValue({ status: 'ok', data: [{ ...maria, active: false }] });

    await press('Disattiva guida');

    expect(screen.getByRole('alert')).toHaveTextContent('non è confermato. La guida risulta disattivata.');
    expect(button('Riattiva guida')).toBeInTheDocument();
  });

  it('keeps the card when the state cannot be read either', async () => {
    activeMock.mockResolvedValue('unconfirmed');
    await openGuide();
    guidesMock.mockResolvedValue({ status: 'unavailable' });

    await press('Disattiva guida');

    expect(screen.getByRole('alert')).toHaveTextContent('non è confermato. Riprova più tardi.');
    expect(field('Nome')).toHaveValue('Maria');
  });
});

describe('a guide with booked visits', () => {
  const first = {
    bookingId: 41,
    day: '2027-01-12',
    start: '10:00',
    contactName: 'Anna Verdi',
    guide: { id: 7, firstName: 'Luca', lastName: 'Toscano' },
  };
  const second = { ...first, bookingId: 42, day: '2027-01-14', contactName: 'Paolo Neri' };
  const FIRST_ROW = 'martedì 12 gennaio 2027, 10:00 · Anna Verdi: passa a Luca Toscano';
  const SECOND_ROW = 'giovedì 14 gennaio 2027, 10:00 · Paolo Neri: passa a Luca Toscano';
  const seen = [{ bookingId: 41, day: '2027-01-12', start: '10:00', guideId: 7 }];
  const toConfirm = { status: 'to-confirm' as const, reassignments: [first] };
  const noOther = { status: 'no-other-guide' as const, slots: [{ day: '2027-01-12', start: '10:00' }] };
  const NOTE = 'Disattivando una guida con prenotazioni future, il sistema le riassegna.';
  const REFUSAL =
    'In questi orari non c’è un’altra guida libera che parla la lingua della visita: martedì 12 gennaio 2027 alle ' +
    '10:00. Prima modifica o cancella queste prenotazioni in «Prenotazioni», oppure rendi disponibile un’altra guida.';
  const DEACTIVATE = 'Disattivare Maria Rossi? Queste visite passano a un’altra guida:';
  const SAVE = 'Salvare le modifiche? Queste visite passano a un’altra guida:';
  const CHANGED = 'Nel frattempo le prenotazioni sono cambiate. Controlla di nuovo l’elenco.';

  const dialog = (name: string) => screen.getByRole('dialog', { name });
  const rows = () => screen.getAllByRole('listitem').map((item) => item.textContent);

  beforeEach(stubModalDialog);

  it('says on the card of an active guide what happens to its visits', async () => {
    await openGuide();

    expect(screen.getByText(new RegExp(NOTE))).toHaveTextContent(
      `${NOTE} Se per un orario non c’è un’altra guida, la disattivazione è rifiutata.`,
    );
  });

  it.each([
    ['a guide that is not active', () => openGuide('Anna Pugliese')],
    ['a new guide', openNewGuide],
  ])('has no such note on the card of %s', async (_case, open) => {
    await open();

    expect(screen.queryByText(new RegExp(NOTE))).not.toBeInTheDocument();
  });

  it('asks before moving the visits, and changes nothing with «No»', async () => {
    activeMock.mockResolvedValue(toConfirm);
    await openGuide();
    await userEvent.type(field('Nome'), ' Grazia');

    await press('Disattiva guida');

    const window_ = within(dialog(DEACTIVATE));
    expect(window_.getByRole('list')).toHaveTextContent(FIRST_ROW);
    expect(window_.getByText('Il QR code resta valido. Non parte nessuna email: avvisa tu i gruppi.')).toBeVisible();
    await press('No');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(FIRST_ROW)).not.toBeInTheDocument();
    expect(activeMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText('attiva')).toBeInTheDocument();
    expect(field('Nome')).toHaveValue('Maria Grazia');
  });

  it('deactivates with «Sì», and keeps the moved visits on the screen', async () => {
    activeMock.mockResolvedValueOnce(toConfirm);
    await openGuide();
    await press('Disattiva guida');

    await press('Sì');

    expect(activeMock).toHaveBeenLastCalledWith(1, false, seen);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Guida disattivata. Avvisa tu i gruppi.')).toHaveAttribute('role', 'status');
    expect(rows()).toContain(FIRST_ROW);
    expect(screen.getByText('disattivata')).toBeInTheDocument();
    await press('Riattiva guida');
    expect(rows()).toContain(FIRST_ROW);
    // The guide is active again: only the warning stays true.
    expect(screen.getByText('Avvisa tu i gruppi.')).toHaveAttribute('role', 'status');
    expect(screen.queryByText(/Guida disattivata/)).not.toBeInTheDocument();
  });

  it('shows the new list when the bookings changed after it was read', async () => {
    activeMock.mockResolvedValueOnce(toConfirm).mockResolvedValueOnce({
      status: 'to-confirm',
      reassignments: [first, second],
    });
    await openGuide();
    await press('Disattiva guida');

    await press('Sì');

    const window_ = within(dialog(`${CHANGED} ${DEACTIVATE}`));
    expect(window_.getAllByRole('listitem').map((item) => item.textContent)).toEqual([FIRST_ROW, SECOND_ROW]);
    await press('Sì');
    expect(activeMock).toHaveBeenLastCalledWith(1, false, [...seen, { ...seen[0], bookingId: 42, day: '2027-01-14' }]);
    expect(screen.getByText('Guida disattivata. Avvisa tu i gruppi.')).toBeInTheDocument();
  });

  it('says why the guide is not deactivated', async () => {
    activeMock.mockResolvedValue(noOther);
    await openGuide();

    await press('Disattiva guida');

    expect(screen.getByRole('alert')).toHaveTextContent(`La guida non è stata disattivata. ${REFUSAL}`);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('attiva')).toBeInTheDocument();
  });

  it('asks before saving changes that move visits, and keeps the values with «No»', async () => {
    updateMock.mockResolvedValue(toConfirm);
    await openGuide();
    await userEvent.type(field('Nome'), ' Grazia');

    await press('Salva modifiche');

    expect(within(dialog(SAVE)).getByRole('list')).toHaveTextContent(FIRST_ROW);
    await press('No');
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(field('Nome')).toHaveValue('Maria Grazia');
    expect(leavingIsStopped()).toBe(true);
  });

  it('saves with «Sì», and stays on the card with the moved visits', async () => {
    updateMock.mockResolvedValueOnce(toConfirm);
    await openGuide();
    await userEvent.type(field('Nome'), ' Grazia');
    await press('Salva modifiche');

    await press('Sì');

    expect(updateMock).toHaveBeenLastCalledWith(1, expect.objectContaining({ firstName: 'Maria Grazia' }), seen);
    expect(screen.getByText('Modifiche salvate. Avvisa tu i gruppi.')).toHaveAttribute('role', 'status');
    expect(rows()).toContain(FIRST_ROW);
    expect(leavingIsStopped()).toBe(false);
    await press('‹ Torna all’elenco');
    expect(screen.queryByText(FIRST_ROW)).not.toBeInTheDocument();
    expect(heading('Guide')).toHaveFocus();
  });

  it('calls the guide by the name just saved, in the title and in the next question', async () => {
    updateMock.mockResolvedValueOnce(toConfirm);
    activeMock.mockResolvedValue(toConfirm);
    await openGuide();
    await userEvent.type(field('Nome'), ' Grazia ');
    await press('Salva modifiche');
    await press('Sì');

    expect(heading('Modifica guida · Maria Grazia Rossi')).toBeInTheDocument();
    await press('Disattiva guida');

    expect(dialog('Disattivare Maria Grazia Rossi? Queste visite passano a un’altra guida:')).toBeInTheDocument();
  });

  it('says why the changes are not saved, and keeps the values', async () => {
    updateMock.mockResolvedValue(noOther);
    await openGuide();
    await userEvent.type(field('Nome'), ' Grazia');

    await press('Salva modifiche');

    expect(screen.getByRole('alert')).toHaveTextContent(`Non è stato salvato niente. ${REFUSAL}`);
    expect(field('Nome')).toHaveValue('Maria Grazia');
  });
});
