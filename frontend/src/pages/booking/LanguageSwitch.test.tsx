import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { createBooking } from '../../api/bookings';
import { fetchSlots } from '../../api/slots';
import { fetchTariffs } from '../../api/tariffs';
import { BookingPage } from './BookingPage';

jest.mock('../../api/slots');
jest.mock('../../api/tariffs');
jest.mock('../../api/bookings');

const fetchSlotsMock = jest.mocked(fetchSlots);
const createBookingMock = jest.mocked(createBooking);

const button = (name: string) => screen.getByRole('button', { name });
const title = () => screen.getByRole('heading', { level: 1 });
const field = (name: string) => screen.getByRole('textbox', { name });
/** The button of one language of the page, named in that language. */
const pageLanguage = (name: string) => button(name);
const radio = (name: string) => screen.getByRole('radio', { name });
const alerts = () => screen.getAllByRole('alert').map((alert) => alert.textContent).join('');

async function open() {
  const user = userEvent.setup();
  const view = render(<BookingPage />);
  // The question the page opens with.
  await user.click(screen.getByRole('button', { name: /^(Continue|Continua)$/ }));
  await screen.findByRole('button', { name: /Next month|Mese successivo/ });
  return { user, view };
}

async function toContact(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: /12 January 2027$/ }));
  await user.click(button('10:00'));
  await user.click(radio('Maria Tour in English'));
  await user.click(button('Continue'));
  await user.click(await screen.findByRole('button', { name: 'Other rates' }));
  await user.type(screen.getByRole('textbox', { name: 'Reduced' }), '4');
  await user.click(button('Continue'));
}

async function fillContact(user: UserEvent) {
  await user.type(field('Full name'), 'Anna Prova');
  await user.type(field('Email'), 'anna@example.com');
  await user.type(field('Phone'), '+39 000 0000000');
}

const broken = () => {
  throw new Error('SecurityError');
};

beforeEach(() => {
  localStorage.clear();
  fetchSlotsMock.mockReset().mockResolvedValue({
    status: 'ok',
    data: [{ day: '2027-01-12', slots: [{ start: '10:00', guides: [{ id: 7, name: 'Maria', language: 'en' }] }] }],
  });
  jest.mocked(fetchTariffs).mockResolvedValue({
    status: 'ok',
    data: { tariffs: [{ tariff: 'reduced', ticketPrice: 500, guideFee: 500 }], groupLimits: { min: 1, max: 16 } },
  });
  createBookingMock.mockReset().mockResolvedValue({
    status: 'ok',
    alreadyMade: false,
    booking: { day: '2027-01-12', start: '10:00', language: 'en', participants: 4, total: 4000, guideName: 'Maria', code: '7K3M-9QXT-2BFW' },
  });
});
afterEach(() => jest.restoreAllMocks());

describe('the language of the page', () => {
  it('keeps the answer to the question', async () => {
    const user = userEvent.setup();
    render(<BookingPage />);
    await user.click(screen.getByRole('radio', { name: /^Residents/ }));

    await user.click(pageLanguage('Italiano'));

    expect(screen.getByRole('radio', { name: /^Residenti a Corigliano-Rossano/ })).toBeChecked();
  });

  it('is chosen with one of five short names, in a group that says what they are', async () => {
    await open();

    const choices = within(screen.getByRole('group', { name: 'Page language' })).getAllByRole('button');
    const names = ['Italiano', 'English', 'Español', 'Français', 'Deutsch'];
    // The label is read, not shown: the header stays light.
    expect(screen.queryByText('Page language')).not.toBeInTheDocument();
    expect(choices.map((item) => item.textContent)).toEqual(['IT', 'EN', 'ES', 'FR', 'DE']);
    expect(choices.map((item) => item.getAttribute('aria-label'))).toEqual(names);
    expect(choices.map((item) => item.title)).toEqual(names);
    expect(choices.map((item) => item.lang)).toEqual(['it', 'en', 'es', 'fr', 'de']);
    expect(choices.map((item) => item.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false', 'false']);
    // The flags are those of the guides only.
    expect(choices.map((item) => item.querySelector('svg'))).toEqual(Array(5).fill(null));
  });

  it('can be chosen from the keyboard', async () => {
    const { user } = await open();

    pageLanguage('Italiano').focus();
    await user.keyboard('{Enter}');

    expect(pageLanguage('Italiano')).toHaveAttribute('aria-pressed', 'true');
    expect(title()).toHaveTextContent('Quando desidera venire?');
  });

  it('changes texts, tab title and dates at once, and keeps the focus', async () => {
    const { user } = await open();

    await user.click(pageLanguage('Italiano'));

    expect(pageLanguage('Italiano')).toHaveFocus();
    expect(title()).toHaveTextContent('Quando desidera venire?');
    expect(document.documentElement.lang).toBe('it');
    expect(document.title).toBe('Prenota una visita · Museo del Codex');
    expect(screen.getByRole('heading', { name: 'Gennaio 2027' })).toBeInTheDocument();
  });

  it('keeps day, time and guide, without reading the times again', async () => {
    const { user } = await open();
    await user.click(screen.getByRole('button', { name: /12 January 2027$/ }));
    await user.click(button('10:00'));
    await user.click(radio('Maria Tour in English'));

    await user.click(pageLanguage('Italiano'));

    expect(button('10:00')).toHaveAttribute('aria-pressed', 'true');
    // The language of the guide is now written in Italian.
    expect(radio('Maria Visita in inglese')).toBeChecked();
    expect(fetchSlotsMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the step and all that was chosen and typed, halfway through', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'unknown' });
    const { user } = await open();
    await toContact(user);
    await fillContact(user);
    await user.click(button('Pay and confirm'));

    await user.click(pageLanguage('Italiano'));

    expect(pageLanguage('Italiano')).toHaveFocus();
    expect(title()).toHaveTextContent('I suoi dati');
    expect(field('Nome e cognome')).toHaveValue('Anna Prova');
    expect(screen.getByRole('region', { name: 'La sua visita' })).toHaveTextContent(
      /Martedì 12 gennaio.*10:00.*GuidaMaria \(Inglese\).*4.*40\s€/,
    );
    expect(alerts()).toBe('Non sappiamo se la prenotazione è riuscita. Riprovi: non ne farà due.');

    await user.click(button('Paga e conferma'));

    // Same content, same requestId: only the language of the email changes.
    const [first, second] = createBookingMock.mock.calls.map(([request]) => request);
    expect(second).toEqual({ ...first, pageLanguage: 'it' });
  });

  it('is not a change of the booking, when it was already made', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'unknown' });
    createBookingMock.mockResolvedValueOnce({
      status: 'ok',
      alreadyMade: true,
      booking: {
        day: '2027-01-12',
        start: '10:00',
        language: 'en',
        participants: 4,
        total: 4000,
        guideName: 'Maria',
        code: '7K3M-9QXT-2BFW',
      },
    });
    const { user } = await open();
    await toContact(user);
    await fillContact(user);
    await user.click(button('Pay and confirm'));

    await user.click(pageLanguage('Italiano'));
    await user.click(button('Paga e conferma'));

    expect(title()).toHaveTextContent('Prenotazione confermata');
    expect(alerts()).toBe('');
  });

  it('rewrites the messages already on screen', async () => {
    const { user } = await open();
    await toContact(user);
    await user.click(button('Pay and confirm'));

    await user.click(pageLanguage('Italiano'));

    expect(field('Nome e cognome')).toHaveAccessibleDescription('Scriva il suo nome e cognome.');
  });

  it('can be changed on the confirmation too', async () => {
    const { user } = await open();
    await toContact(user);
    await fillContact(user);
    await user.click(button('Pay and confirm'));

    await user.click(pageLanguage('Italiano'));

    expect(title()).toHaveTextContent('Prenotazione confermata');
    expect(screen.getByText('Totale pagato').nextSibling).toHaveTextContent(/40\s€/);
    // They are in the PDF.
    expect(
      screen.queryByRole('heading', { name: 'Per modificare o annullare contatti il museo' }),
    ).not.toBeInTheDocument();
  });

  it('is found again when the visitor comes back', async () => {
    const { user, view } = await open();
    await user.click(pageLanguage('Italiano'));
    view.unmount();

    await open();

    expect(pageLanguage('Italiano')).toHaveAttribute('aria-pressed', 'true');
    expect(title()).toHaveTextContent('Quando desidera venire?');
  });

  it('works also when the browser refuses to store it', async () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(broken);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(broken);
    const { user } = await open();

    await user.click(pageLanguage('Italiano'));

    expect(title()).toHaveTextContent('Quando desidera venire?');
  });
});
