import { act, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { type BookingResult, createBooking } from '../../api/bookings';
import { fetchSlots } from '../../api/slots';
import { fetchTariffs, type TariffList } from '../../api/tariffs';
import { BookingPage } from './BookingPage';

jest.mock('../../api/slots');
jest.mock('../../api/tariffs');
jest.mock('../../api/bookings');

const fetchSlotsMock = jest.mocked(fetchSlots);
const fetchTariffsMock = jest.mocked(fetchTariffs);
const createBookingMock = jest.mocked(createBooking);

const days = [{ day: '2027-01-12', slots: ['10:00', '11:30'] }];

function tariffList(school = 300, min = 4): TariffList {
  return {
    tariffs: [
      { tariff: 'full', ticketPrice: 700, guideFee: 500 },
      { tariff: 'reduced', ticketPrice: 500, guideFee: 500 },
      { tariff: 'youth', ticketPrice: 400, guideFee: 500 },
      { tariff: 'school', ticketPrice: school, guideFee: 500 },
      { tariff: 'childUnder7', ticketPrice: 0, guideFee: 0 },
      { tariff: 'disability', ticketPrice: 0, guideFee: 500 },
    ],
    groupLimits: { min, max: 16 },
  };
}

const confirmed: Extract<BookingResult, { status: 'ok' }> = {
  status: 'ok',
  alreadyMade: false,
  booking: { day: '2027-01-12', start: '10:00', language: 'en', participants: 4, total: 3200, guideName: 'Maria' },
};

const button = (name: string) => screen.getByRole('button', { name });
const title = () => screen.getByRole('heading', { level: 1 });
const field = (name: string) => screen.getByRole('textbox', { name });
const alerts = () => screen.getAllByRole('alert').map((alert) => alert.textContent).join('');
const sentRequest = (call: number) => createBookingMock.mock.calls[call][0];

async function open() {
  const user = userEvent.setup();
  render(<BookingPage />);
  await screen.findByRole('button', { name: 'Next month' });
  return user;
}

async function chooseTime(user: UserEvent, time = '10:00') {
  await user.click(screen.getByRole('button', { name: /12 January 2027$/ }));
  await user.click(button(time));
}

async function toParticipants() {
  const user = await open();
  await chooseTime(user);
  await user.click(button('Continue'));
  await screen.findByRole('textbox', { name: 'School groups' });
  return user;
}

async function toContact(people = '4') {
  const user = await toParticipants();
  await user.type(field('School groups'), people);
  await user.click(button('Continue'));
  return user;
}

async function fillContact(user: UserEvent) {
  await user.type(field('Full name'), 'Anna Prova');
  await user.type(field('Email'), 'anna@example.com');
  await user.type(field('Phone'), '+39 000 0000000');
}

async function toPayment() {
  const user = await toContact();
  await fillContact(user);
  return user;
}

beforeEach(() => {
  fetchSlotsMock.mockReset().mockResolvedValue({ status: 'ok', data: days });
  fetchTariffsMock.mockReset().mockResolvedValue({ status: 'ok', data: tariffList() });
  createBookingMock.mockReset().mockResolvedValue(confirmed);
});

describe('the first step', () => {
  it('leaves the focus where it is on the page just opened', async () => {
    await open();

    expect(title()).not.toHaveFocus();
    expect(title()).toHaveAccessibleDescription('Step 1 of 3 · Date and time');
  });

  it('says what is missing instead of going on', async () => {
    const user = await open();

    await user.click(button('Continue'));
    expect(alerts()).toBe('Choose a day and a time to continue.');
    await user.click(screen.getByRole('button', { name: /12 January 2027$/ }));
    expect(alerts()).toBe('Choose a time to continue.');
    await user.click(button('11:30'));

    expect(alerts()).toBe('');
    expect(title()).toHaveTextContent('When would you like to visit?');
  });

  it('lets only one time be chosen', async () => {
    const user = await open();
    await chooseTime(user);

    await user.click(button('11:30'));

    expect(button('10:00')).toHaveAttribute('aria-pressed', 'false');
    expect(button('11:30')).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('the participants', () => {
  it('moves the focus to the title of the step', async () => {
    await toParticipants();

    expect(title()).toHaveTextContent('Who is coming?');
    expect(title()).toHaveFocus();
    expect(title()).toHaveAccessibleDescription('Step 2 of 3 · Participants');
  });

  it('shows the six tariffs with their price, the guide fee and the limits', async () => {
    await toParticipants();

    expect(screen.getAllByRole('textbox')).toHaveLength(6);
    expect(field('School groups')).toHaveAccessibleDescription('€3 per person');
    expect(field('People with a disability over 74% and their companions')).toHaveAccessibleDescription(
      'Free ticket, you only pay for the guide',
    );
    expect(screen.getByText(/plus the guide fee: €5 per person/)).toBeInTheDocument();
    expect(screen.getByText('A group has from 4 to 16 people.')).toBeInTheDocument();
  });

  it('adds, removes and takes a typed number, updating the total', async () => {
    const user = await toParticipants();

    await user.click(button('Add: Full price'));
    await user.click(button('Add: Full price'));
    await user.click(button('Remove: Full price'));
    await user.type(field('School groups'), '12');

    expect(field('Full price')).toHaveValue('1');
    expect(field('School groups')).toHaveValue('12');
    expect(screen.getByText('Total · 13 people').parentElement).toHaveTextContent('€108');
  });

  it('does not go below zero', async () => {
    const user = await toParticipants();

    await user.click(button('Remove: Full price'));

    expect(field('Full price')).toHaveValue('0');
    expect(button('Remove: Full price')).toHaveAttribute('aria-disabled', 'true');
  });

  it('does not go on with a group too small, and says why', async () => {
    const user = await toParticipants();
    await user.type(field('School groups'), '3');
    expect(alerts()).toBe('');

    await user.click(button('Continue'));

    expect(alerts()).toBe('The group must have from 4 to 16 people. People chosen: 3.');
    expect(title()).toHaveTextContent('Who is coming?');
  });

  it('says at once that a group is too big', async () => {
    const user = await toParticipants();

    await user.type(field('School groups'), '17');

    expect(alerts()).toContain('People chosen: 17.');
  });

  it('says when the prices cannot be read', async () => {
    fetchTariffsMock.mockResolvedValue({ status: 'unavailable' });
    const user = await open();
    await chooseTime(user);

    await user.click(button('Continue'));

    expect(await screen.findByText(/The service is not available/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
    expect(button('Back')).toBeInTheDocument();
  });
});

describe('going back', () => {
  it('keeps everything that was chosen and typed', async () => {
    const user = await toContact();
    await user.type(field('Full name'), 'Anna');

    await user.click(button('Back'));
    await user.click(button('Back'));
    expect(button('10:00')).toHaveAttribute('aria-pressed', 'true');
    expect(title()).toHaveFocus();
    await user.click(button('Continue'));
    expect(field('School groups')).toHaveValue('4');
    await user.click(button('Continue'));

    expect(field('Full name')).toHaveValue('Anna');
  });

  it('drops the time that the new visit language does not have', async () => {
    const user = await toParticipants();
    await user.click(button('Back'));
    fetchSlotsMock.mockResolvedValue({ status: 'ok', data: [{ day: '2027-01-12', slots: ['11:30'] }] });

    await user.selectOptions(screen.getByRole('combobox', { name: 'Tour language' }), 'de');
    await screen.findByRole('button', { name: '11:30' });
    await user.click(button('Continue'));

    expect(alerts()).toBe('Choose a time to continue.');
  });
});

describe('the contact and the payment', () => {
  it('shows what is being booked, with no box to accept', async () => {
    await toContact();

    expect(screen.getByRole('region', { name: 'Your visit' })).toHaveTextContent(
      /DayTuesday 12 January.*Time10:00.*Tour languageEnglish.*People4.*€32/,
    );
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByText('Simulated payment: nothing is charged.')).toBeInTheDocument();
  });

  it('shows the errors next to the fields and goes to the first one', async () => {
    const user = await toContact();
    await user.type(field('Full name'), 'Anna');

    await user.click(button('Pay and confirm'));

    expect(field('Email')).toHaveFocus();
    expect(field('Email')).toHaveAccessibleDescription(/enter an email address/);
    expect(field('Phone')).toHaveAttribute('aria-invalid', 'true');
    expect(field('Full name')).toHaveAttribute('aria-invalid', 'false');
    expect(createBookingMock).not.toHaveBeenCalled();
  });

  it('sends the booking and shows what the server answers', async () => {
    const user = await toPayment();

    await user.click(button('Pay and confirm'));

    expect(sentRequest(0)).toEqual({
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      day: '2027-01-12',
      start: '10:00',
      language: 'en',
      participants: { school: 4 },
      contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
      total: 3200,
    });
    expect(title()).toHaveTextContent('Booking confirmed');
    expect(title()).toHaveFocus();
    expect(screen.getByText('Guide').nextSibling).toHaveTextContent('Maria');
    expect(screen.getByText('Total paid').nextSibling).toHaveTextContent('€32');
    expect(screen.getByRole('heading', { name: 'To change or cancel, contact the museum' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+39 0983 525263' })).toBeInTheDocument();
  });

  it('cannot be sent twice, and keeps the focus on the button', async () => {
    let answer: (result: BookingResult) => void = () => {};
    createBookingMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const user = await toPayment();

    await user.click(button('Pay and confirm'));
    await user.click(button('Pay and confirm'));
    await user.click(button('Back'));

    expect(createBookingMock).toHaveBeenCalledTimes(1);
    expect(button('Pay and confirm')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Sending your booking…')).toBeInTheDocument();
    expect(title()).toHaveTextContent('Your details');
    button('Pay and confirm').focus();
    await act(async () => answer({ status: 'unknown' }));
    expect(button('Pay and confirm')).toHaveFocus();
  });

  it('sends the same request again when the outcome is unknown', async () => {
    createBookingMock.mockResolvedValue({ status: 'unknown' });
    const user = await toPayment();

    await user.click(button('Pay and confirm'));
    expect(alerts()).toContain('it will not make a second one');
    await user.click(button('Pay and confirm'));

    expect(sentRequest(1).requestId).toBe(sentRequest(0).requestId);
  });

  it('says when the booking is rejected', async () => {
    createBookingMock.mockResolvedValue({ status: 'rejected' });
    const user = await toPayment();

    await user.click(button('Pay and confirm'));

    expect(alerts()).toContain('was not accepted');
  });

  it('goes back to the times, read again, when the slot is gone, keeping the rest', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'SLOT_NOT_AVAILABLE' });
    const user = await toPayment();
    fetchSlotsMock.mockResolvedValue({ status: 'ok', data: [{ day: '2027-01-12', slots: ['11:30'] }] });

    await user.click(button('Pay and confirm'));

    expect(title()).toHaveTextContent('When would you like to visit?');
    expect(title()).toHaveFocus();
    expect(alerts()).toContain('no longer available');
    expect(await screen.findByRole('button', { name: '11:30' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: '10:00' })).not.toBeInTheDocument();
    await user.click(button('11:30'));
    await user.click(button('Continue'));
    await user.click(button('Continue'));
    expect(field('Email')).toHaveValue('anna@example.com');
    expect(screen.queryByText(/no longer available/)).not.toBeInTheDocument();
  });

  it('shows the new total and asks to confirm again when the prices have changed', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'TOTAL_CHANGED' });
    const user = await toPayment();
    fetchTariffsMock.mockResolvedValue({ status: 'ok', data: tariffList(400) });

    await user.click(button('Pay and confirm'));

    expect(alerts()).toContain('the total is now €36');
    expect(createBookingMock).toHaveBeenCalledTimes(1);
    await user.click(button('Pay and confirm'));
    expect(sentRequest(1).total).toBe(3600);
    expect(sentRequest(1).requestId).not.toBe(sentRequest(0).requestId);
  });

  it('says the service is not available when the new prices cannot be read', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'TOTAL_CHANGED' });
    const user = await toPayment();
    fetchTariffsMock.mockResolvedValue({ status: 'unavailable' });

    await user.click(button('Pay and confirm'));

    expect(within(screen.getByRole('main')).getByText(/The service is not available/)).toBeInTheDocument();
  });

  it('says the service is not available when the new limits cannot be read', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'GROUP_SIZE_OUT_OF_LIMITS' });
    const user = await toPayment();
    fetchTariffsMock.mockResolvedValue({ status: 'unavailable' });

    await user.click(button('Pay and confirm'));

    expect(alerts()).toContain('The service is not available');
    expect(title()).toHaveTextContent('Your details');
  });

  it('goes back to the participants, with the new limits, when the group is outside them', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'GROUP_SIZE_OUT_OF_LIMITS' });
    const user = await toPayment();
    fetchTariffsMock.mockResolvedValue({ status: 'ok', data: tariffList(300, 6) });

    await user.click(button('Pay and confirm'));

    expect(title()).toHaveTextContent('Who is coming?');
    expect(alerts()).toContain('The group limits have changed.');
    expect(alerts()).toContain('from 6 to 16 people. People chosen: 4.');
  });
});

describe('after a lost answer', () => {
  const alreadyMade: BookingResult = { ...confirmed, alreadyMade: true };
  const notIncluded = /changes you made after first sending it are not included/;

  async function loseTheAnswer() {
    createBookingMock.mockResolvedValueOnce({ status: 'unknown' });
    const user = await toPayment();
    await user.click(button('Pay and confirm'));
    return user;
  }

  async function changeTime(user: UserEvent, time: string) {
    await user.click(button('Back'));
    await user.click(button('Back'));
    await user.click(button(time));
    await user.click(button('Continue'));
    await user.click(button('Continue'));
  }

  async function correctPhone(user: UserEvent) {
    await user.clear(field('Phone'));
    await user.type(field('Phone'), '+39 111 1111111');
  }

  it('keeps the request when the phone is corrected, and says that the correction is not in it', async () => {
    const user = await loseTheAnswer();
    createBookingMock.mockResolvedValue(alreadyMade);

    await correctPhone(user);
    await user.click(button('Pay and confirm'));

    expect(sentRequest(1).requestId).toBe(sentRequest(0).requestId);
    expect(sentRequest(1).contact.phone).toBe('+39 111 1111111');
    expect(title()).toHaveTextContent('Booking confirmed');
    expect(alerts()).toMatch(notIncluded);
    expect(screen.getByRole('link', { name: '+39 0983 525263' })).toBeInTheDocument();
  });

  it('keeps the request when the time is changed, and shows the booking already made', async () => {
    const user = await loseTheAnswer();
    createBookingMock.mockResolvedValue(alreadyMade);

    await changeTime(user, '11:30');
    await user.click(button('Pay and confirm'));

    expect(sentRequest(1).requestId).toBe(sentRequest(0).requestId);
    expect(sentRequest(1).start).toBe('11:30');
    expect(screen.getByText('Time').nextSibling).toHaveTextContent('10:00');
    expect(alerts()).toMatch(notIncluded);
  });

  it('says nothing about changes when there are none', async () => {
    const user = await loseTheAnswer();
    createBookingMock.mockResolvedValue(alreadyMade);

    await user.click(button('Pay and confirm'));

    expect(title()).toHaveTextContent('Booking confirmed');
    expect(alerts()).toBe('');
  });

  it('takes the new data when the first request had not booked', async () => {
    const user = await loseTheAnswer();

    await correctPhone(user);
    await user.click(button('Pay and confirm'));

    expect(sentRequest(1).requestId).toBe(sentRequest(0).requestId);
    expect(title()).toHaveTextContent('Booking confirmed');
    expect(alerts()).toBe('');
  });

  it('makes a new request for a new time once the server says nothing was booked', async () => {
    const user = await loseTheAnswer();
    createBookingMock.mockResolvedValueOnce({ status: 'SLOT_NOT_AVAILABLE' });
    await user.click(button('Pay and confirm'));

    await user.click(await screen.findByRole('button', { name: '11:30' }));
    await user.click(button('Continue'));
    await user.click(button('Continue'));
    await user.click(button('Pay and confirm'));

    expect(sentRequest(1).requestId).toBe(sentRequest(0).requestId);
    expect(sentRequest(2).requestId).not.toBe(sentRequest(0).requestId);
    expect(alerts()).toBe('');
  });
});

describe('the confirmation', () => {
  it('says that no email arrives, before the contacts', async () => {
    const user = await toPayment();

    await user.click(button('Pay and confirm'));

    const line = screen.getByText('No email will be sent: please make a note of the day and time of your visit.');
    const contacts = screen.getByRole('heading', { name: 'To change or cancel, contact the museum' });
    expect(line.compareDocumentPosition(contacts)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
