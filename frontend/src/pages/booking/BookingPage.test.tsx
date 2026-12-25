import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type BookableDays, fetchSlots } from '../../api/slots';
import { BookingPage } from './BookingPage';

jest.mock('../../api/slots');

const fetchSlotsMock = jest.mocked(fetchSlots);

/** From 30 January to 2 February 2027, with visits on the days given. */
function answer(visits: Record<string, string[]>): BookableDays {
  const days = ['2027-01-30', '2027-01-31', '2027-02-01', '2027-02-02'];
  return { status: 'ok', data: days.map((day) => ({ day, slots: visits[day] ?? [] })) };
}

const visits = answer({ '2027-01-30': ['10:00', '11:30'], '2027-02-02': ['15:00'] });

const button = (name: RegExp) => screen.getByRole('button', { name });
const day = (date: string) => button(new RegExp(`${date} 2027$`));
const closedDay = (date: string) => button(new RegExp(`${date} 2027, no tours available$`));
const monthTitle = () => screen.getByRole('heading', { level: 2, name: / 2027$/ });
const visitLanguage = () => screen.getByRole('combobox', { name: 'Tour language' });
const times = () => within(screen.getByRole('list')).getAllByRole('listitem').map((item) => item.textContent);

async function open(result: BookableDays = visits) {
  fetchSlotsMock.mockResolvedValue(result);
  render(<BookingPage />);
  await screen.findByRole('button', { name: 'Next month' });
  return userEvent.setup();
}

beforeEach(() => fetchSlotsMock.mockReset());

describe('BookingPage', () => {
  it('starts, with the title and language of the interface, asking for visits in that language', () => {
    fetchSlotsMock.mockReturnValue(new Promise(() => {}));

    render(<BookingPage />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('When would you like to visit?');
    expect(screen.getByRole('status')).toHaveTextContent('Loading tours…');
    expect(visitLanguage()).toHaveValue('en');
    expect(fetchSlotsMock).toHaveBeenCalledWith('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Book a guided tour · Museo del Codex');
  });

  it('offers the five languages, named in the language of the interface', async () => {
    await open();

    const names = within(visitLanguage()).getAllByRole('option').map((option) => option.textContent);
    expect(names).toEqual(['Italian', 'English', 'Spanish', 'French', 'German']);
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

  it('keeps month and day when the visit language changes and the day still has visits', async () => {
    const user = await open();
    await user.click(button(/^Next month$/));
    await user.click(day('2 February'));
    fetchSlotsMock.mockResolvedValue(answer({ '2027-02-02': ['17:30'] }));

    await user.selectOptions(visitLanguage(), 'de');

    expect(fetchSlotsMock).toHaveBeenLastCalledWith('de');
    expect(await screen.findByRole('list')).toBeInTheDocument();
    expect(monthTitle()).toHaveTextContent('February 2027');
    expect(times()).toEqual(['17:30']);
  });

  it('drops the chosen day when it has no visits in the new language', async () => {
    const user = await open();
    await user.click(day('30 January'));
    fetchSlotsMock.mockResolvedValue(answer({ '2027-02-02': ['17:30'] }));

    await user.selectOptions(visitLanguage(), 'de');

    expect(await screen.findByText('Choose a day to see the times.')).toBeInTheDocument();
    expect(closedDay('30 January')).toBeDisabled();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('ignores an answer that arrives after the visit language has changed again', async () => {
    const user = await open();
    let answerLate: (result: BookableDays) => void = () => {};
    fetchSlotsMock.mockReturnValueOnce(new Promise((resolve) => (answerLate = resolve)));
    fetchSlotsMock.mockResolvedValueOnce(answer({ '2027-01-31': ['10:00'] }));

    await user.selectOptions(visitLanguage(), 'de');
    await user.selectOptions(visitLanguage(), 'fr');
    await screen.findByRole('button', { name: /31 January 2027$/ });
    await act(async () => answerLate(answer({ '2027-01-30': ['10:00'] })));

    expect(day('31 January')).toBeEnabled();
    expect(closedDay('30 January')).toBeDisabled();
  });

  it('opens on the first month with visits, not always on the one of today', async () => {
    await open(answer({ '2027-02-02': ['15:00'] }));

    expect(monthTitle()).toHaveTextContent('February 2027');
  });

  it('follows the first month with visits until the visitor chooses a month', async () => {
    const user = await open();
    fetchSlotsMock.mockResolvedValue(answer({ '2027-02-02': ['17:30'] }));

    await user.selectOptions(visitLanguage(), 'de');

    expect(await screen.findByRole('heading', { level: 2, name: 'February 2027' })).toBeInTheDocument();
  });

  it('stays on the month chosen when it has no visits in the new language', async () => {
    const user = await open();
    await user.click(button(/^Next month$/));
    fetchSlotsMock.mockResolvedValue(answer({ '2027-01-30': ['10:00'] }));

    await user.selectOptions(visitLanguage(), 'de');
    await screen.findByRole('button', { name: 'Next month' });

    expect(monthTitle()).toHaveTextContent('February 2027');
  });

  it('keeps the same live regions, and fills them afterwards, when the visit language changes', async () => {
    const user = await open();
    await user.click(day('30 January'));
    const status = screen.getByRole('status');
    const alerts = screen.getAllByRole('alert');
    const times = screen.getByRole('list').closest('[aria-live]');
    let answerLater: (result: BookableDays) => void = () => {};
    fetchSlotsMock.mockReturnValueOnce(new Promise((resolve) => (answerLater = resolve)));

    await user.selectOptions(visitLanguage(), 'de');

    expect(status).toHaveTextContent('Loading tours…');
    expect(times).toBeInTheDocument();
    expect(times).toBeEmptyDOMElement();

    await act(async () => answerLater(visits));

    expect(status).toBeInTheDocument();
    expect(status).toBeEmptyDOMElement();
    expect(times).toContainElement(screen.getByRole('list'));

    fetchSlotsMock.mockResolvedValueOnce({ status: 'unavailable' });
    await user.selectOptions(visitLanguage(), 'fr');

    expect(alerts.some((alert) => alert.textContent?.includes('The service is not available'))).toBe(true);
  });

  it('says when there are no visits at all in the language, instead of the calendar', async () => {
    fetchSlotsMock.mockResolvedValue(answer({}));

    render(<BookingPage />);

    expect(await screen.findByText(/There are no tours in the chosen language/)).toHaveRole('status');
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
    expect(visitLanguage()).toBeInTheDocument();
  });

  it('says it also after the visitor has chosen a month', async () => {
    const user = await open();
    await user.click(button(/^Next month$/));
    fetchSlotsMock.mockResolvedValue(answer({}));

    await user.selectOptions(visitLanguage(), 'es');

    expect(await screen.findByText(/There are no tours in the chosen language/)).toHaveRole('status');
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
  });

  it('says when the service is not available', async () => {
    fetchSlotsMock.mockResolvedValue({ status: 'unavailable' });

    render(<BookingPage />);

    expect(await screen.findByText(/The service is not available/)).toBeInTheDocument();
    expect(screen.getByText(/The service is not available/).parentElement).toHaveAttribute('role', 'alert');
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
  });

  it('does not send to the museum who can find a visit', async () => {
    await open();

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it.each([
    ['there are no visits in the language', answer({})],
    ['the service is not available', { status: 'unavailable' } as const],
  ])('gives the contacts of the museum when %s', async (_case, result) => {
    fetchSlotsMock.mockResolvedValue(result);

    render(<BookingPage />);

    expect(await screen.findByRole('heading', { name: 'Contact the museum' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+39 0983 525263' })).toHaveAttribute('href', 'tel:+390983525263');
    expect(screen.getByRole('link', { name: '+39 340 4759406' })).toHaveAttribute('href', 'tel:+393404759406');
    expect(screen.getByRole('link', { name: 'info@museocodexrossano.it' })).toHaveAttribute(
      'href',
      'mailto:info@museocodexrossano.it',
    );
  });
});
