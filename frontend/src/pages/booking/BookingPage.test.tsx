import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type BookableDays, fetchSlots } from '../../api/slots';
import { fetchTariffs } from '../../api/tariffs';
import { BookingPage } from './BookingPage';

jest.mock('../../api/slots');
jest.mock('../../api/tariffs');

const fetchSlotsMock = jest.mocked(fetchSlots);

/** From 30 January to 2 February 2027, with visits on the days given, no guide free. */
function answer(visits: Record<string, string[]>): BookableDays {
  const days = ['2027-01-30', '2027-01-31', '2027-02-01', '2027-02-02'];
  const slotsOf = (day: string) => (visits[day] ?? []).map((start) => ({ start, guides: [] }));
  return { status: 'ok', data: days.map((day) => ({ day, slots: slotsOf(day) })) };
}

const visits = answer({ '2027-01-30': ['10:00', '11:30'], '2027-02-02': ['15:00'] });

const button = (name: RegExp) => screen.getByRole('button', { name });
const day = (date: string) => button(new RegExp(`${date} 2027$`));
const closedDay = (date: string) => button(new RegExp(`${date} 2027, no visits available$`));
const monthTitle = () => screen.getByRole('heading', { level: 2, name: / 2027$/ });
const times = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

/** Answers the question the page opens with, so that the calendar is there. */
async function start() {
  const view = render(<BookingPage />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  return { ...view, user };
}

async function open(result: BookableDays = visits) {
  fetchSlotsMock.mockResolvedValue(result);
  const { user } = await start();
  await screen.findByRole('button', { name: 'Next month' });
  return user;
}

beforeEach(() => {
  fetchSlotsMock.mockReset();
  jest.mocked(fetchTariffs).mockResolvedValue({ status: 'unavailable' });
});

describe('BookingPage', () => {
  it('starts, with the title and language of the interface, asking for the visits', async () => {
    fetchSlotsMock.mockReturnValue(new Promise(() => {}));

    await start();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('When would you like to visit?');
    expect(screen.getByRole('status')).toHaveTextContent('Loading visits…');
    expect(fetchSlotsMock).toHaveBeenCalledTimes(1);
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Book a visit · Museo del Codex');
  });

  it('shows the whole first month, with only the days with visits enabled', async () => {
    await open();

    expect(monthTitle()).toHaveTextContent('January 2027');
    expect(day('30 January')).toBeEnabled();
    expect(closedDay('31 January')).toBeDisabled();
    // Before the first day received: nothing to book.
    expect(closedDay('Friday,? 1 January')).toBeDisabled();
  });

  it('moves between the months received, and stops at both ends', async () => {
    const user = await open();
    expect(button(/^Previous month$/)).toHaveAttribute('aria-disabled', 'true');

    await user.click(button(/^Previous month$/));
    expect(monthTitle()).toHaveTextContent('January 2027');
    await user.click(button(/^Next month$/));

    expect(monthTitle()).toHaveTextContent('February 2027');
    expect(day('2 February')).toBeEnabled();
    expect(closedDay('28 February')).toBeDisabled();
    expect(button(/^Next month$/)).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the times of the day chosen, also from the keyboard', async () => {
    const user = await open();
    expect(screen.getByText('Choose a day to see the times.')).toBeInTheDocument();

    day('30 January').focus();
    await user.keyboard('{Enter}');

    expect(day('30 January')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { level: 3, name: /30 January · available times/ })).toBeInTheDocument();
    expect(times()).toEqual(['10:00', '11:30']);
  });

  it('announces the times in a region that is there, empty, before they are', async () => {
    let answerLater: (result: BookableDays) => void = () => {};
    fetchSlotsMock.mockReturnValueOnce(new Promise((resolve) => (answerLater = resolve)));
    const { container, user } = await start();
    const region = container.querySelector('[aria-live="polite"]');
    expect(region).toBeInTheDocument();
    expect(region).toBeEmptyDOMElement();

    await act(async () => answerLater(visits));
    await user.click(day('30 January'));

    // The same node: a region that appears already filled is not announced by some screen readers.
    expect(region).toBeInTheDocument();
    expect(region).toContainElement(screen.getByRole('list'));
  });

  it('opens on the first month with visits, not always on the one of today', async () => {
    await open(answer({ '2027-02-02': ['15:00'] }));

    expect(monthTitle()).toHaveTextContent('February 2027');
  });

  it('keeps the same live regions, and fills them afterwards, when the times are read again', async () => {
    let answerLater: (result: BookableDays) => void = () => {};
    fetchSlotsMock.mockResolvedValueOnce({ status: 'unavailable' });
    const { user } = await start();
    const retry = await screen.findByRole('button', { name: 'Try again' });
    const status = screen.getByRole('status');
    const alerts = screen.getAllByRole('alert');
    fetchSlotsMock.mockReturnValueOnce(new Promise((resolve) => (answerLater = resolve)));

    await user.click(retry);
    await user.click(retry);

    expect(fetchSlotsMock).toHaveBeenCalledTimes(2);
    expect(retry).toHaveFocus();
    expect(status).toHaveTextContent('Loading visits…');

    await act(async () => answerLater(visits));

    expect(status).toBeInTheDocument();
    expect(status).toBeEmptyDOMElement();
    alerts.forEach((alert) => expect(alert).toBeInTheDocument());
    expect(retry).not.toBeInTheDocument();
    // The button is gone: the focus goes to the title of the step, not back to the top of the page.
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(monthTitle()).toHaveTextContent('January 2027');
  });

  it('says when there are no visits at all, instead of the calendar', async () => {
    fetchSlotsMock.mockResolvedValue(answer({}));

    await start();

    expect(await screen.findByText(/There are no visits available/)).toHaveRole('status');
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
  });

  it('says when the service is not available', async () => {
    fetchSlotsMock.mockResolvedValue({ status: 'unavailable' });

    await start();

    expect(await screen.findByText(/The service is not available/)).toBeInTheDocument();
    expect(screen.getByText(/The service is not available/).parentElement).toHaveAttribute('role', 'alert');
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
  });

  it('does not send to the museum who can find a visit', async () => {
    await open();

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it.each([
    ['there are no visits', answer({})],
    ['the service is not available', { status: 'unavailable' } as const],
  ])('gives the contacts of the museum when %s', async (_case, result) => {
    fetchSlotsMock.mockResolvedValue(result);

    await start();

    expect(await screen.findByRole('heading', { name: 'Contact the museum' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+39 0983 525263' })).toHaveAttribute('href', 'tel:+390983525263');
    expect(screen.getByRole('link', { name: '+39 340 4759406' })).toHaveAttribute('href', 'tel:+393404759406');
    // The two numbers are one group under their term, apart from the email: the group is what makes a row.
    const rowOf = (name: string) => screen.getByRole('link', { name }).closest('dd')!.parentElement!;
    expect(rowOf('+39 340 4759406')).toBe(rowOf('+39 0983 525263'));
    expect(rowOf('+39 0983 525263')).toHaveTextContent(/^Phone\+39 0983 525263\+39 340 4759406$/);
    expect(screen.getByRole('link', { name: 'info@museocodexrossano.it' })).toHaveAttribute(
      'href',
      'mailto:info@museocodexrossano.it',
    );
  });
});
