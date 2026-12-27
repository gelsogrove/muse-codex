import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fetchPricesAndLimits, savePricesAndLimits, type PricesAndLimits, type SaveResult } from '../../../api/pricesAndLimits';
import { hasUnsavedChanges } from '../useUnsavedChanges';
import { PricesAndLimitsPage } from './PricesAndLimitsPage';

jest.mock('../../../api/pricesAndLimits');

const fetchMock = jest.mocked(fetchPricesAndLimits);
const saveMock = jest.mocked(savePricesAndLimits);

const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';
const EXPIRED = 'La sessione è scaduta. Ricarica la pagina per accedere di nuovo.';
const SAVED = 'Modifiche salvate.';

const initial: PricesAndLimits = {
  prices: { full: 700, reduced: 500, youth: 400, school: 300, guideFee: 500 },
  groupLimits: { min: 4, max: 16 },
  maxSimultaneousVisits: null,
  slotCapacity: 50,
};

const field = (name: string) => screen.getByRole('textbox', { name });
const full = () => field('Intero in euro');
const min = () => field('Partecipanti minimi per gruppo');
const max = () => field('Partecipanti massimi per gruppo');
const visits = () => field('Visite contemporanee al massimo');
const saveButton = () => screen.getByRole('button', { name: 'Salva' });
const save = () => userEvent.click(saveButton());
const status = () => screen.getByRole('status');

async function write(input: HTMLElement, text: string) {
  await userEvent.clear(input);
  if (text) {
    await userEvent.type(input, text);
  }
}

async function openScreen(configuration = initial) {
  fetchMock.mockResolvedValue({ status: 'ok', data: configuration });
  render(<PricesAndLimitsPage />);
  await screen.findByRole('button', { name: 'Salva' });
}

beforeEach(() => {
  jest.resetAllMocks();
  saveMock.mockResolvedValue('ok');
});

describe('PricesAndLimitsPage', () => {
  it('shows the initial prices and limits', async () => {
    await openScreen();

    expect(screen.getByRole('heading', { level: 2, name: 'Prezzi e limiti' })).toBeInTheDocument();
    expect(full()).toHaveValue('7');
    expect(field('Ridotto in euro')).toHaveValue('5');
    expect(field('Ridotto ragazzi 7 - 17 in euro')).toHaveValue('4');
    expect(field('Scuole in euro')).toHaveValue('3');
    expect(field('Guida, a persona (bambini esclusi) in euro')).toHaveValue('5');
    expect(min()).toHaveValue('4');
    expect(max()).toHaveValue('16');
    expect(visits()).toHaveValue('');
    expect(visits()).toHaveAttribute('placeholder', 'nessuno');
    expect(screen.getByText(/quelle già fatte non cambiano/)).toBeInTheDocument();
  });

  it('lists the tariffs in order, the free ones as text', async () => {
    await openScreen();

    const rows = within(screen.getByRole('table', { name: 'Prezzi' })).getAllByRole('rowheader');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Intero in euro',
      'Ridotto in euro',
      'Ridotto ragazzi 7 - 17 in euro',
      'Scuole in euro',
      'Bambini sotto i 7 anni',
      'Persone con disabilità oltre il 74%, con accompagnatore',
      'Guida, a persona (bambini esclusi) in euro',
    ]);
    expect(screen.getAllByText('Gratis')).toHaveLength(2);
    expect(screen.getByRole('row', { name: 'Durata di uno slot 60 minuti (fissa)' })).toBeInTheDocument();
  });

  it('says that it is loading', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));

    render(<PricesAndLimitsPage />);

    expect(status()).toHaveTextContent('Caricamento');
  });

  it.each([
    ['unavailable', UNAVAILABLE],
    ['expired', EXPIRED],
  ] as const)('shows only a message when the values are %s', async (result, message) => {
    fetchMock.mockResolvedValue({ status: result });

    render(<PricesAndLimitsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('saves everything together and shows the prices in their clean form', async () => {
    await openScreen();
    await write(full(), '7.5');
    await write(visits(), '2');

    await save();

    expect(saveMock).toHaveBeenCalledWith({
      ...initial,
      prices: { ...initial.prices, full: 750 },
      maxSimultaneousVisits: 2,
    });
    expect(full()).toHaveValue('7,50');
    expect(status()).toHaveTextContent(SAVED);
    expect(hasUnsavedChanges()).toBe(false);
  });

  it('removes the confirmation at the next change', async () => {
    await openScreen();
    await save();

    await write(max(), '20');

    expect(status()).toBeEmptyDOMElement();
  });

  it('removes the limit of simultaneous visits when the field is emptied', async () => {
    await openScreen({ ...initial, maxSimultaneousVisits: 3 });
    await write(visits(), '');

    await save();

    expect(saveMock).toHaveBeenCalledWith(initial);
  });

  it.each([
    ['a price over 100 euro', full, '101'],
    ['a price with three decimals', full, '7,505'],
    ['an empty price', full, ''],
    ['an empty minimum', min, ''],
    ['an empty maximum', max, ''],
    ['a maximum of 0', max, '0'],
    ['a decimal minimum', min, '2,5'],
    ['a limit of visits of 0', visits, '0'],
    ['a limit of visits made of spaces', visits, '  '],
  ])('does not save %s', async (_case, input, text) => {
    await openScreen();
    await write(input(), text);

    await save();

    expect(input()).toBeInvalid();
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('says which values are allowed', async () => {
    await openScreen();

    expect(full()).toHaveAttribute('title', 'Da 0 a 100 euro, con al massimo due decimali');
    expect(min()).toHaveAttribute('title', 'Un numero intero da 1 a 100');
    expect(visits()).toHaveAttribute('title', 'Un numero intero da 1 a 100, oppure vuoto per nessun limite');
  });

  it.each([
    ['invalid-group-limits', 'Il minimo di partecipanti non può essere più alto del massimo.'],
    ['invalid-request', 'il server ha rifiutato i dati'],
    ['unavailable', 'Salvataggio non confermato.'],
  ] as const)('keeps the values when the save answers %s', async (result, message) => {
    saveMock.mockResolvedValue(result);
    await openScreen();
    await write(min(), '10');
    await write(max(), '8');

    await save();

    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(min()).toHaveValue('10');
    expect(max()).toHaveValue('8');
    expect(status()).toBeEmptyDOMElement();
    expect(hasUnsavedChanges()).toBe(true);
  });

  it('asks to log in again when the session ends while saving', async () => {
    saveMock.mockResolvedValue('expired');
    await openScreen();
    await write(full(), '8');

    await save();

    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(hasUnsavedChanges()).toBe(false);
  });

  it('does not save twice nor change the values while saving, and keeps the focus', async () => {
    let answer!: (result: SaveResult) => void;
    saveMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await openScreen();

    await save();
    await save();
    expect(saveButton()).toHaveFocus();
    await userEvent.type(full(), '1');

    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
    expect(full()).toHaveValue('7');
    expect(full()).toHaveAttribute('readonly');

    await act(async () => answer('ok'));
    expect(full()).not.toHaveAttribute('readonly');
  });

  it('compares the values, not the order in which the database gives back the keys', async () => {
    // jsonb returns the shortest keys first.
    await openScreen({
      slotCapacity: 50,
      maxSimultaneousVisits: null,
      groupLimits: { max: 16, min: 4 },
      prices: { full: 700, youth: 400, school: 300, reduced: 500, guideFee: 500 },
    });
    expect(hasUnsavedChanges()).toBe(false);

    await write(full(), '8');
    expect(hasUnsavedChanges()).toBe(true);

    await write(full(), '7');
    expect(hasUnsavedChanges()).toBe(false);
  });

  it('warns about unsaved changes only while the values differ from the saved ones', async () => {
    await openScreen();
    expect(hasUnsavedChanges()).toBe(false);

    await write(full(), '7,00');
    expect(hasUnsavedChanges()).toBe(false);

    await write(full(), '8');
    expect(hasUnsavedChanges()).toBe(true);

    await write(full(), '7');
    expect(hasUnsavedChanges()).toBe(false);

    await write(full(), 'x');
    expect(hasUnsavedChanges()).toBe(true);
  });
});

describe('the capacity of a slot', () => {
  const capacity = () => field('Capienza di uno slot (persone)');

  it('is a required whole number from 1 to 999, saved with the rest', async () => {
    await openScreen();
    expect(capacity()).toHaveValue('50');
    expect(capacity()).toBeRequired();
    expect(capacity()).toHaveAttribute('title', 'Un numero intero da 1 a 999');

    await write(capacity(), '120');
    await save();

    expect(saveMock).toHaveBeenCalledWith({ ...initial, slotCapacity: 120 });
  });

  it('is not saved when it is not allowed', async () => {
    await openScreen();

    await write(capacity(), '1000');
    await save();

    expect(saveMock).not.toHaveBeenCalled();
  });
});
