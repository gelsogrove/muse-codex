import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  fetchCalendarDays,
  fetchCalendarSettings,
  saveCalendarSettings,
  setCalendarDayOpen,
  type CalendarDay,
  type Loaded,
} from '../../../api/calendar';
import { CalendarPage } from './CalendarPage';
import { winter } from './testData';

jest.mock('../../../api/calendar');

const settingsMock = jest.mocked(fetchCalendarSettings);
const daysMock = jest.mocked(fetchCalendarDays);
const saveMock = jest.mocked(saveCalendarSettings);
const dayMock = jest.mocked(setCalendarDayOpen);

const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';
const EXPIRED = 'La sessione è scaduta. Ricarica la pagina per accedere di nuovo.';
const settings = { periods: [winter], specialClosures: ['01-01'] };

/** One open day in the middle of the month asked for. */
const daysOf = (month: string, slots = ['10:00']): Loaded<CalendarDay[]> => ({
  status: 'ok',
  data: [{ day: `${month}-15`, slots }],
});

const day = (name = 'venerdì 15 gennaio 2027, aperto') => screen.findByRole('button', { name });
const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => userEvent.click(button(name));

async function openScreen() {
  render(<CalendarPage />);
  await day();
}

/** A change that waits for «Salva». */
async function renameThePeriod() {
  await press('Modifica Inverno');
  await userEvent.type(screen.getByLabelText('Nome'), '!');
}
const renamed = { ...winter, name: 'Inverno!' };

/** True when the page asks the browser to warn before leaving. */
const leavingIsStopped = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2027, 0, 20), advanceTimers: true });
  jest.resetAllMocks();
  settingsMock.mockResolvedValue({ status: 'ok', data: settings });
  daysMock.mockImplementation(async (month) => daysOf(month));
});

afterEach(() => jest.useRealTimers());

describe('CalendarPage', () => {
  it('shows periods, the month of today and the closures', async () => {
    await openScreen();

    expect(screen.getByRole('heading', { level: 2, name: 'Calendario · aperture e orari' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader')).toHaveTextContent('Inverno');
    expect(screen.getByRole('heading', { name: 'Gennaio 2027' })).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('1 gennaio');
    expect(daysMock).toHaveBeenCalledWith('2027-01');
  });

  it('says that it is loading', () => {
    settingsMock.mockReturnValue(new Promise(() => {}));
    daysMock.mockReturnValue(new Promise(() => {}));

    render(<CalendarPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Caricamento');
  });

  it.each([
    ['unavailable', UNAVAILABLE],
    ['expired', EXPIRED],
  ] as const)('shows only a message when the settings are %s', async (status, message) => {
    settingsMock.mockResolvedValue({ status });

    render(<CalendarPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says that the month is unavailable', async () => {
    daysMock.mockResolvedValue({ status: 'unavailable' });

    render(<CalendarPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(UNAVAILABLE);
  });

  it('asks to log in again when the session ends while reading a month', async () => {
    await openScreen();
    daysMock.mockResolvedValue({ status: 'expired' });

    await press('Mese successivo');

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
  });
});

describe('CalendarPage months', () => {
  it('does not show the days of the old month while the new one loads', async () => {
    await openScreen();
    daysMock.mockReturnValue(new Promise(() => {}));

    await press('Mese precedente');

    expect(screen.getByRole('heading', { name: 'Dicembre 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /2027, aperto/ })).not.toBeInTheDocument();
  });

  it('ignores the late answer of a month left behind', async () => {
    await openScreen();
    let answerLate!: (result: Loaded<CalendarDay[]>) => void;
    daysMock.mockReturnValueOnce(new Promise((resolve) => (answerLate = resolve)));

    await press('Mese successivo');
    await press('Mese successivo');
    await day('lunedì 15 marzo 2027, aperto');
    await act(async () => answerLate(daysOf('2027-02')));

    expect(button('lunedì 15 marzo 2027, aperto')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /febbraio/ })).not.toBeInTheDocument();
  });
});

describe('CalendarPage days', () => {
  it('saves a touched day, reads the month again and keeps the focus and the other changes', async () => {
    dayMock.mockResolvedValue('ok');
    await openScreen();
    await renameThePeriod();
    daysMock.mockImplementation(async (month) => daysOf(month, []));

    await userEvent.click(await day());

    const closed = await day('venerdì 15 gennaio 2027, chiuso');
    expect(dayMock).toHaveBeenCalledWith('2027-01-15', false);
    expect(closed).toHaveFocus();
    expect(screen.getByLabelText('Nome')).toHaveValue('Inverno!');
  });

  it('does not send a second request for a day that is being saved', async () => {
    dayMock.mockReturnValue(new Promise(() => {}));
    await openScreen();

    await userEvent.dblClick(await day());

    expect(dayMock).toHaveBeenCalledTimes(1);
  });

  it('reads the month again when the change of a day is not confirmed', async () => {
    dayMock.mockResolvedValue('unavailable');
    await openScreen();
    // The server saved it, but the answer was lost.
    daysMock.mockImplementation(async (month) => daysOf(month, []));

    await userEvent.click(await day());

    expect(await day('venerdì 15 gennaio 2027, chiuso')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La modifica di venerdì 15 gennaio 2027 non è confermata: controlla nel calendario se il giorno è aperto o chiuso.',
    );
  });

  it('says only that the service is unavailable when the month cannot be read again either', async () => {
    dayMock.mockResolvedValue('unavailable');
    await openScreen();
    daysMock.mockResolvedValue({ status: 'unavailable' });

    await userEvent.click(await day());

    expect(await screen.findByRole('alert')).toHaveTextContent(UNAVAILABLE);
    expect(screen.getByRole('alert')).not.toHaveTextContent('confermata');
  });

  it('keeps the message of a day while another one is read again', async () => {
    daysMock.mockImplementation(async (month) => ({
      status: 'ok',
      data: [
        { day: `${month}-15`, slots: ['10:00'] },
        { day: `${month}-16`, slots: ['10:00'] },
      ],
    }));
    let answerFirst!: (result: 'unavailable') => void;
    let answerSecond!: (result: 'ok') => void;
    dayMock
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockReturnValueOnce(new Promise((resolve) => (answerSecond = resolve)));
    await openScreen();

    // Both are touched before either has an answer.
    await userEvent.click(await day());
    await userEvent.click(await day('sabato 16 gennaio 2027, aperto'));
    await act(async () => answerFirst('unavailable'));
    await act(async () => answerSecond('ok'));

    expect(daysMock).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('alert')).toHaveTextContent('venerdì 15 gennaio 2027 non è confermata');
  });

  it.each([
    ['the month changes', 'Mese successivo'],
    ['«Salva» is pressed', 'Salva'],
  ])('removes the message of a day when %s', async (_when, name) => {
    dayMock.mockResolvedValue('unavailable');
    saveMock.mockResolvedValue('ok');
    await openScreen();
    await userEvent.click(await day());
    await screen.findByRole('alert');

    await press(name);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows and reads the new month when the month changes while a day is being saved', async () => {
    let answer!: (result: 'ok') => void;
    dayMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await openScreen();
    await userEvent.click(await day());

    await press('Mese successivo');
    await act(async () => answer('ok'));

    expect(screen.getByRole('heading', { name: 'Febbraio 2027' })).toBeInTheDocument();
    expect(await day('lunedì 15 febbraio 2027, aperto')).toBeInTheDocument();
    expect(daysMock).toHaveBeenLastCalledWith('2027-02');
  });

  it('asks to log in again when the session is over', async () => {
    dayMock.mockResolvedValue('expired');
    await openScreen();

    await userEvent.click(await day());

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
  });
});

describe('CalendarPage periods', () => {
  const form = (title: string) => within(screen.getByRole('region', { name: title }));

  it('updates the table while a period is edited, and gives the focus back on close', async () => {
    await openScreen();
    await press('Modifica Inverno');

    fireEvent.change(form('Modifica periodo').getByLabelText('Mattina alle'), { target: { value: '12:00' } });

    expect(screen.getByRole('cell', { name: '9:30 - 12:00' })).toBeInTheDocument();
    await press('Chiudi');
    expect(screen.queryByRole('region', { name: 'Modifica periodo' })).not.toBeInTheDocument();
    expect(button('Modifica Inverno')).toHaveFocus();
  });

  it('adds a new empty period', async () => {
    await openScreen();

    await press('+ Nuovo periodo');

    expect(screen.getByRole('heading', { name: 'Nuovo periodo' })).toHaveFocus();
    expect(form('Nuovo periodo').getByLabelText('Nome')).toHaveValue('');
    expect(screen.getAllByRole('rowheader')).toHaveLength(2);
    await press('Chiudi');
    expect(button('+ Nuovo periodo')).toHaveFocus();
  });

  it('deletes a period', async () => {
    await openScreen();
    await press('Modifica Inverno');

    await press('Elimina');

    expect(screen.queryByRole('rowheader')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Modifica periodo' })).not.toBeInTheDocument();
    expect(button('+ Nuovo periodo')).toHaveFocus();
  });
});

describe('CalendarPage save', () => {
  it('saves the periods with the closures as they are, then reads the month again', async () => {
    saveMock.mockResolvedValue('ok');
    await openScreen();
    // The region is there before the message, so that screen readers announce it.
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    await renameThePeriod();
    daysMock.mockImplementation(async (month) => daysOf(month, []));

    await press('Salva');

    expect(await day('venerdì 15 gennaio 2027, chiuso')).toBeInTheDocument();
    expect(status).toHaveTextContent('Modifiche salvate.');
    expect(saveMock).toHaveBeenCalledWith({ periods: [renamed], specialClosures: ['01-01'] });
    await userEvent.type(screen.getByLabelText('Nome'), '!');
    expect(status).toBeEmptyDOMElement();
  });

  it('cannot be changed or saved again while saving', async () => {
    saveMock.mockReturnValue(new Promise(() => {}));
    await openScreen();

    await press('Salva');
    await press('Salva');

    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(button('Salva')).toHaveAttribute('aria-disabled', 'true');
    expect(button('+ Nuovo periodo')).toBeDisabled();
    expect(button('Modifica Inverno')).toBeDisabled();
    expect(button('Togli la chiusura: 1 gennaio')).toBeDisabled();
    expect(button('Mese successivo')).toBeDisabled();
  });

  it.each([
    ['invalid-periods', 'Controlla i periodi'],
    ['invalid-opening-hours', 'Controlla gli orari'],
    ['invalid-request', 'campo vuoto o non valido'],
    ['unavailable', UNAVAILABLE],
  ] as const)('announces the outcome %s and keeps the values', async (result, message) => {
    saveMock.mockResolvedValue(result);
    await openScreen();
    await renameThePeriod();

    await press('Salva');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Nome')).toHaveValue('Inverno!');
    expect(screen.queryByText('Modifiche salvate.')).not.toBeInTheDocument();
  });

  it('asks to log in again when the session is over', async () => {
    saveMock.mockResolvedValue('expired');
    await openScreen();

    await press('Salva');

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
  });
});

describe('CalendarPage closures', () => {
  const remove = 'Togli la chiusura: 1 gennaio';
  const NOT_CONFIRMED = 'La modifica alle chiusure speciali non è confermata';

  it('saves an added date at once and reads the month again', async () => {
    saveMock.mockResolvedValue('ok');
    await openScreen();
    daysMock.mockImplementation(async (month) => daysOf(month, []));

    await press('+ Aggiungi data');
    await userEvent.selectOptions(screen.getByLabelText('Giorno'), '15');
    await userEvent.selectOptions(screen.getByLabelText('Mese'), 'gennaio');
    await press('Aggiungi');

    expect(await day('venerdì 15 gennaio 2027, chiuso')).toBeInTheDocument();
    expect(saveMock).toHaveBeenCalledWith({ periods: [winter], specialClosures: ['01-01', '01-15'] });
    expect(button('Togli la chiusura: 15 gennaio')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Chiusure speciali salvate.');
    expect(leavingIsStopped()).toBe(false);
  });

  it('does not save the periods being edited, and does not lose them', async () => {
    saveMock.mockResolvedValue('ok');
    await openScreen();
    await renameThePeriod();

    await press(remove);

    expect(await screen.findByText('Nessuna chiusura speciale.')).toBeInTheDocument();
    expect(saveMock).toHaveBeenCalledWith({ periods: [winter], specialClosures: [] });
    expect(screen.getByLabelText('Nome')).toHaveValue('Inverno!');
    expect(leavingIsStopped()).toBe(true);
  });

  it('changes only that closure of what the server has now, even if someone else saved meanwhile', async () => {
    saveMock.mockResolvedValue('ok');
    await openScreen();
    settingsMock.mockResolvedValue({
      status: 'ok',
      data: { periods: [renamed], specialClosures: ['01-01', '05-01'] },
    });

    await press(remove);

    expect(await screen.findByRole('button', { name: 'Togli la chiusura: 1 maggio' })).toBeInTheDocument();
    expect(saveMock).toHaveBeenCalledWith({ periods: [renamed], specialClosures: ['05-01'] });
  });

  it('does not bring back a closure that someone else removed meanwhile', async () => {
    saveMock.mockResolvedValue('ok');
    await openScreen();
    settingsMock.mockResolvedValue({ status: 'ok', data: { ...settings, specialClosures: ['05-01'] } });

    await press('+ Aggiungi data');
    await press('Aggiungi Pasqua');

    expect(await screen.findByRole('button', { name: 'Togli la chiusura: Pasqua' })).toBeInTheDocument();
    expect(saveMock).toHaveBeenCalledWith({ periods: [winter], specialClosures: ['05-01', 'easter'] });
    expect(screen.queryByRole('button', { name: remove })).not.toBeInTheDocument();
  });

  it('keeps a period edited while the closure is being saved', async () => {
    let answer!: (result: 'ok') => void;
    saveMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await openScreen();

    await press(remove);
    await renameThePeriod();
    await act(async () => answer('ok'));

    expect(screen.getByText('Nessuna chiusura speciale.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('Inverno!');
    expect(leavingIsStopped()).toBe(true);
  });

  it.each([
    ['unavailable', UNAVAILABLE],
    ['expired', EXPIRED],
  ] as const)('saves nothing when the settings of the server are %s', async (status, message) => {
    await openScreen();
    settingsMock.mockResolvedValue({ status });

    await press(remove);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('shows the closure until it is really removed, and saves nothing else meanwhile', async () => {
    saveMock.mockReturnValue(new Promise(() => {}));
    await openScreen();

    await press(remove);
    await press(remove);
    await press('Salva');

    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(button(remove)).toHaveAttribute('aria-disabled', 'true');
    expect(button('Salva')).toHaveAttribute('aria-disabled', 'true');
  });

  it.each([
    ['saved it anyway', [], 'Nessuna chiusura speciale.'],
    ['did not save it', ['01-01'], '1 gennaio'],
  ])('reads the closures again when a change is not confirmed and the server %s', async (_case, onServer, shown) => {
    saveMock.mockResolvedValue('unavailable');
    await openScreen();
    settingsMock
      .mockResolvedValueOnce({ status: 'ok', data: settings })
      .mockResolvedValue({ status: 'ok', data: { ...settings, specialClosures: onServer } });

    await press(remove);

    expect(await screen.findByRole('alert')).toHaveTextContent(`${NOT_CONFIRMED}: controlla l’elenco.`);
    expect(screen.getByText(shown)).toBeInTheDocument();
    expect(leavingIsStopped()).toBe(false);
  });

  it('says that nothing is confirmed when the closures cannot be read again', async () => {
    saveMock.mockResolvedValue('unavailable');
    await openScreen();
    settingsMock.mockResolvedValueOnce({ status: 'ok', data: settings }).mockResolvedValue({ status: 'unavailable' });

    await press(remove);

    expect(await screen.findByRole('alert')).toHaveTextContent(`${NOT_CONFIRMED}. ${UNAVAILABLE}`);
    expect(button(remove)).toBeInTheDocument();
  });

  it('asks to log in again when the session ends while the closures are read again', async () => {
    saveMock.mockResolvedValue('unavailable');
    await openScreen();
    settingsMock.mockResolvedValueOnce({ status: 'ok', data: settings }).mockResolvedValue({ status: 'expired' });

    await press(remove);

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
  });

  it('asks to log in again when the session is over', async () => {
    saveMock.mockResolvedValue('expired');
    await openScreen();

    await press(remove);

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
  });
});

describe('CalendarPage bookings', () => {
  const booked = { status: 'booked' as const, days: ['2027-01-12', '2027-01-14'] };
  const REFUSED =
    'Non è stato salvato niente. Resterebbero fuori le prenotazioni di questi giorni: ' +
    'martedì 12 gennaio 2027, giovedì 14 gennaio 2027. Prima spostale o cancellale in «Prenotazioni».';

  it('says that a booked day was not closed, keeping it open with the focus', async () => {
    dayMock.mockResolvedValue({ status: 'booked', days: ['2027-01-15'] });
    await openScreen();

    await userEvent.click(await day());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Venerdì 15 gennaio 2027 non è stato chiuso: ha prenotazioni. Prima spostale o cancellale in «Prenotazioni».',
    );
    expect(button('venerdì 15 gennaio 2027, aperto')).toHaveFocus();
    expect(daysMock).toHaveBeenCalledTimes(2);
  });

  it('lists the booked days of a refused «Salva» and keeps the values', async () => {
    saveMock.mockResolvedValue(booked);
    await openScreen();
    await renameThePeriod();

    await press('Salva');

    expect((await screen.findByRole('alert')).textContent).toBe(REFUSED);
    expect(screen.getByLabelText('Nome')).toHaveValue('Inverno!');
    expect(button('Salva')).toHaveFocus();
    expect(screen.queryByText('Modifiche salvate.')).not.toBeInTheDocument();
    expect(leavingIsStopped()).toBe(true);
  });

  it('lists the booked days of a refused special closure, without reading the closures again', async () => {
    saveMock.mockResolvedValue(booked);
    await openScreen();

    await press('+ Aggiungi data');
    await press('Aggiungi Pasqua');

    expect((await screen.findByRole('alert')).textContent).toBe(REFUSED);
    expect(screen.getByRole('listitem')).toHaveTextContent('1 gennaio');
    expect(button('+ Aggiungi data')).toHaveFocus();
    // Once to open the page, once before saving.
    expect(settingsMock).toHaveBeenCalledTimes(2);
    expect(leavingIsStopped()).toBe(false);
  });
});

describe('CalendarPage warning on leaving', () => {
  async function changeAPeriod() {
    await openScreen();
    expect(leavingIsStopped()).toBe(false);
    await renameThePeriod();
  }

  it('warns after a change not saved', async () => {
    await changeAPeriod();

    expect(leavingIsStopped()).toBe(true);
  });

  it('stops warning after a successful save', async () => {
    saveMock.mockResolvedValue('ok');
    await changeAPeriod();

    await press('Salva');

    expect(await screen.findByText('Modifiche salvate.')).toBeInTheDocument();
    expect(leavingIsStopped()).toBe(false);
  });

  it.each([
    ['refused', 'invalid-periods'],
    ['not confirmed', 'unavailable'],
  ] as const)('keeps warning after a save %s', async (_outcome, result) => {
    saveMock.mockResolvedValue(result);
    await changeAPeriod();

    await press('Salva');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(leavingIsStopped()).toBe(true);
  });

  it('does not warn after only a touched day, which is saved at once', async () => {
    dayMock.mockResolvedValue('ok');
    await openScreen();
    daysMock.mockImplementation(async (month) => daysOf(month, []));

    await userEvent.click(await day());

    expect(await day('venerdì 15 gennaio 2027, chiuso')).toBeInTheDocument();
    expect(leavingIsStopped()).toBe(false);
  });
});
