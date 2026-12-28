import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fetchStatistics, type Statistics } from '../../../api/statistics';
import type { Loaded } from '../../../api/http';
import { StatisticsPage } from './StatisticsPage';

jest.mock('../../../api/statistics');

const statisticsMock = jest.mocked(fetchStatistics);

const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';
const EXPIRED = 'La sessione è scaduta. Ricarica la pagina per accedere di nuovo.';
const LOADING = 'Caricamento delle statistiche…';
const EMPTY = 'Nessuna prenotazione in questo periodo.';
const NO_GUIDE = 'Nessuna visita con la guida in questo periodo.';

// The example of the task.
const january: Statistics = {
  visitors: 16,
  bookings: 2,
  revenue: 14200,
  months: [{ month: '2027-01', visitors: 16 }],
  languages: [
    { language: 'it', visits: 1 },
    { language: 'en', visits: 1 },
    { language: 'es', visits: 0 },
    { language: 'fr', visits: 0 },
    { language: 'de', visits: 0 },
  ],
  tariffs: [
    { tariff: 'full', people: 3 },
    { tariff: 'reduced', people: 1 },
    { tariff: 'youth', people: 0 },
    { tariff: 'school', people: 12 },
    { tariff: 'free', people: 0 },
  ],
  guides: [
    { id: 7, firstName: 'Maria', lastName: 'Rossi', visits: 1 },
    { id: 9, firstName: 'Luca', lastName: 'Toscano', visits: 1 },
  ],
};

const empty: Statistics = {
  visitors: 0,
  bookings: 0,
  revenue: 0,
  months: [{ month: '2027-03', visitors: 0 }],
  languages: january.languages.map(({ language }) => ({ language, visits: 0 })),
  tariffs: january.tariffs.map(({ tariff }) => ({ tariff, people: 0 })),
  guides: [],
};

const ok = (data: Statistics): Loaded<Statistics> => ({ status: 'ok', data });

const from = () => screen.getByLabelText('Dal');
const to = () => screen.getByLabelText('Al');
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const status = () => screen.getByRole('status');
const rows = (name: string) =>
  within(screen.getByRole('table', { name }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent).filter(Boolean));
const figures = () =>
  screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent?.replace(/\s/g, ' ')]);

function choose(first: string, last: string) {
  fireEvent.change(from(), { target: { value: first } });
  fireEvent.change(to(), { target: { value: last } });
}

/** An answer that arrives only when asked. */
function later() {
  let answer: (result: Loaded<Statistics>) => void = () => {};
  statisticsMock.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return (result: Loaded<Statistics>) => act(async () => answer(result));
}

async function openPage() {
  render(<StatisticsPage />);
  await screen.findByRole('table', { name: 'Visitatori per mese' });
}

beforeEach(() => {
  // Only the date is faked. Past midnight in Rossano, not yet in UTC.
  jest.useFakeTimers({
    now: new Date('2027-01-30T23:30:00Z'),
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'],
  });
  jest.resetAllMocks();
  statisticsMock.mockResolvedValue(ok(january));
});

afterEach(() => jest.useRealTimers());

describe('StatisticsPage', () => {
  it('opens on the last 30 days, today included', async () => {
    await openPage();

    expect(statisticsMock).toHaveBeenCalledWith('2027-01-02', '2027-01-31');
    expect(from()).toHaveValue('2027-01-02');
    expect(to()).toHaveValue('2027-01-31');
    expect(screen.getByRole('heading', { level: 2, name: 'Statistiche' })).toBeInTheDocument();
    expect(screen.getByText('Dal 2 gennaio 2027 al 31 gennaio 2027')).toBeInTheDocument();
  });

  it('shows the totals of the period', async () => {
    await openPage();

    expect(figures()).toEqual([
      ['Visitatori', '16'],
      ['Prenotazioni', '2'],
      ['Incasso simulato', '142 €'],
    ]);
    expect(rows('Visitatori per mese')).toEqual([['Gennaio 2027', '16']]);
    expect(rows('Lingua della visita')).toEqual([
      ['Italiano', '1'],
      ['Inglese', '1'],
      ['Spagnolo', '0'],
      ['Francese', '0'],
      ['Tedesco', '0'],
    ]);
    expect(rows('Persone per tariffa')).toEqual([
      ['Intero', '3'],
      ['Ridotto', '1'],
      ['Ridotto ragazzi 7 - 17', '0'],
      ['Scuole', '12'],
      ['Gratis', '0'],
    ]);
    expect(rows('Visite per guida')).toEqual([
      ['Maria Rossi', '1'],
      ['Luca Toscano', '1'],
    ]);
    expect(screen.queryByText(EMPTY)).not.toBeInTheDocument();
    expect(screen.queryByText(NO_GUIDE)).not.toBeInTheDocument();
  });

  it('announces the loading', async () => {
    const answer = later();
    render(<StatisticsPage />);

    expect(status()).toHaveTextContent(LOADING);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await answer(ok(january));
    expect(status()).toBeEmptyDOMElement();
  });

  it('shows zeros and says so for a period without bookings', async () => {
    statisticsMock.mockResolvedValue(ok(empty));
    await openPage();

    expect(status()).toHaveTextContent(EMPTY);
    expect(figures()).toEqual([
      ['Visitatori', '0'],
      ['Prenotazioni', '0'],
      ['Incasso simulato', '0 €'],
    ]);
    expect(rows('Visitatori per mese')).toEqual([['Marzo 2027', '0']]);
    expect(screen.getByText(NO_GUIDE)).toBeInTheDocument();
  });

  it('says when no visit had a guide', async () => {
    statisticsMock.mockResolvedValue(ok({ ...january, guides: [] }));
    await openPage();

    expect(screen.getByText(NO_GUIDE)).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Visite per guida' })).not.toBeInTheDocument();
    expect(screen.queryByText(EMPTY)).not.toBeInTheDocument();
  });

  it('keeps the numbers of the period written above until «Mostra»', async () => {
    await openPage();

    choose('2027-03-01', '2027-03-31');

    expect(screen.getByText('Dal 2 gennaio 2027 al 31 gennaio 2027')).toBeInTheDocument();
    expect(statisticsMock).toHaveBeenCalledTimes(1);

    statisticsMock.mockResolvedValue(ok(empty));
    await press('Mostra');

    expect(statisticsMock).toHaveBeenLastCalledWith('2027-03-01', '2027-03-31');
    expect(screen.getByText('Dal 1 marzo 2027 al 31 marzo 2027')).toBeInTheDocument();
    expect(figures()[0]).toEqual(['Visitatori', '0']);
  });

  it('is used from the keyboard', async () => {
    await openPage();
    choose('2027-03-01', '2027-03-31');

    await userEvent.type(to(), '{Enter}');

    expect(statisticsMock).toHaveBeenLastCalledWith('2027-03-01', '2027-03-31');
  });

  it('goes back to the last 30 days', async () => {
    await openPage();
    choose('2027-03-01', '2027-03-31');
    await press('Mostra');

    await press('Ultimi 30 giorni');

    expect(statisticsMock).toHaveBeenLastCalledWith('2027-01-02', '2027-01-31');
    expect(from()).toHaveValue('2027-01-02');
    expect(to()).toHaveValue('2027-01-31');
  });

  it.each([
    ['', '2027-01-31', 'Scegli tutte e due le date.'],
    ['2027-02-01', '2027-01-31', 'La data «Al» non può essere prima di «Dal».'],
    ['2020-01-01', '2027-01-31', 'Scegli un periodo di 5 anni al massimo.'],
  ])('refuses the period from «%s» to «%s»', async (first, last, message) => {
    await openPage();
    choose(first, last);

    await press('Mostra');

    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(statisticsMock).toHaveBeenCalledTimes(1);
    // The numbers stay, with their period.
    expect(screen.getByText('Dal 2 gennaio 2027 al 31 gennaio 2027')).toBeInTheDocument();
  });

  it('removes the message once the dates are right', async () => {
    await openPage();
    choose('', '2027-01-31');
    await press('Mostra');

    choose('2027-01-01', '2027-01-31');
    await press('Mostra');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says that the service is unavailable, and tries again with «Mostra»', async () => {
    statisticsMock.mockResolvedValueOnce({ status: 'unavailable' });
    render(<StatisticsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(UNAVAILABLE);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await press('Mostra');

    expect(screen.getByRole('table', { name: 'Visitatori per mese' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('asks to log in again when the session is over', async () => {
    statisticsMock.mockResolvedValue({ status: 'expired' });
    render(<StatisticsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('does not let a late answer replace a newer one', async () => {
    const first = later();
    statisticsMock.mockResolvedValue(ok(empty));
    render(<StatisticsPage />);
    choose('2027-03-01', '2027-03-31');
    await press('Mostra');

    await first(ok(january));

    expect(screen.getByText('Dal 1 marzo 2027 al 31 marzo 2027')).toBeInTheDocument();
    expect(figures()[0]).toEqual(['Visitatori', '0']);
  });
});
