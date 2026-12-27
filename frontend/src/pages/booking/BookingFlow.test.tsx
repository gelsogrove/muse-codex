import { act, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { type BookingResult, createBooking } from '../../api/bookings';
import type { Language } from '../../api/guides';
import { fetchSlots, type SlotGuide } from '../../api/slots';
import { fetchTariffs, type TariffList } from '../../api/tariffs';
import { BookingPage } from './BookingPage';

jest.mock('../../api/slots');
jest.mock('../../api/tariffs');
jest.mock('../../api/bookings');

const fetchSlotsMock = jest.mocked(fetchSlots);
const fetchTariffsMock = jest.mocked(fetchTariffs);
const createBookingMock = jest.mocked(createBooking);

const maria = (language: Language): SlotGuide => ({ id: 7, name: 'Maria', language });
const paola: SlotGuide = { id: 9, name: 'Paola', language: 'es' };

/** The days that can be booked: the same times on both, each with its free guides. */
const bookable = (...times: [string, ...SlotGuide[]][]) => ({
  status: 'ok' as const,
  data: ['2027-01-12', '2027-01-13'].map((day) => ({
    day,
    slots: times.map(([start, ...guides]) => ({ start, guides })),
  })),
});
const slots = bookable(['10:00', maria('it'), maria('en'), paola], ['11:30', maria('en')], ['15:00']);

function tariffList(reduced = 500, min = 4): TariffList {
  return {
    tariffs: [
      { tariff: 'full', ticketPrice: 700, guideFee: 500 },
      { tariff: 'reduced', ticketPrice: reduced, guideFee: 500 },
      { tariff: 'youth', ticketPrice: 400, guideFee: 500 },
      { tariff: 'childUnder7', ticketPrice: 0, guideFee: 0 },
      { tariff: 'disability', ticketPrice: 0, guideFee: 500 },
    ],
    groupLimits: { min, max: 16 },
  };
}

const confirmed: Extract<BookingResult, { status: 'ok' }> = {
  status: 'ok',
  alreadyMade: false,
  booking: { day: '2027-01-12', start: '10:00', language: 'en', participants: 4, total: 4000, guideName: 'Maria', code: '7K3M-9QXT-2BFW' },
};

const button = (name: string) => screen.getByRole('button', { name });
const title = () => screen.getByRole('heading', { level: 1 });
const field = (name: string) => screen.getByRole('textbox', { name });
const alerts = () => screen.getAllByRole('alert').map((alert) => alert.textContent).join('');
const sentRequest = (call: number) => createBookingMock.mock.calls[call][0];

/** The page as it opens, on its question. */
function start() {
  const user = userEvent.setup();
  render(<BookingPage />);
  return user;
}

const answer = (name: RegExp) => screen.getByRole('radio', { name });

/** Answers the question and goes on, as a visitor unless told otherwise. */
async function answerAs(user: UserEvent, who = /^Visitors/) {
  await user.click(answer(who));
  await user.click(button('Continue'));
}

/** On the participants step, the reduced rate of who is not a resident is behind a button. */
async function openReduced(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Other rates' }));
  return screen.getByRole('textbox', { name: 'Reduced' });
}

async function open(who?: RegExp) {
  const user = start();
  await answerAs(user, who);
  await screen.findByRole('button', { name: 'Next month' });
  return user;
}

const day = (date: number) => screen.getByRole('button', { name: new RegExp(`${date} January 2027$`) });

const radio = (name: string) => screen.getByRole('radio', { name });
const guide = (language = 'English') => radio(`Maria Tour in ${language}`);
const noGuide = () => radio('Without a guide Ticket only');

async function chooseTime(user: UserEvent, time = '10:00') {
  await user.click(day(12));
  await user.click(button(time));
}

/** The time, and the guide Maria in the language asked. */
async function chooseVisit(user: UserEvent, language = 'English') {
  await chooseTime(user);
  await user.click(guide(language));
}

async function toParticipants() {
  const user = await open();
  await chooseVisit(user);
  await user.click(button('Continue'));
  await openReduced(user);
  return user;
}

async function toContact(people = '4') {
  const user = await toParticipants();
  await user.type(field('Reduced'), people);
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
  localStorage.clear();
  fetchSlotsMock.mockReset().mockResolvedValue(slots);
  fetchTariffsMock.mockReset().mockResolvedValue({ status: 'ok', data: tariffList() });
  createBookingMock.mockReset().mockResolvedValue(confirmed);
});

describe('the first step', () => {
  it('leaves the focus where it is on the page just opened', async () => {
    start();
    await act(async () => {});

    expect(title()).not.toHaveFocus();
  });

  it('is the first of the three counted, after the question', async () => {
    await open();

    expect(title()).toHaveFocus();
    expect(title()).toHaveAccessibleDescription('Step 1 of 3 · Date and time');
  });

  it('says what is missing instead of going on', async () => {
    const user = await open();

    await user.click(button('Continue'));
    expect(alerts()).toBe('Choose a day and a time to continue.');
    await user.click(day(12));
    expect(alerts()).toBe('Choose a time to continue.');
    await user.click(button('11:30'));

    expect(alerts()).toBe('');
    expect(title()).toHaveTextContent('When would you like to visit?');
  });

  it('shows a button for each time, and one time only can be chosen', async () => {
    const user = await open();
    await chooseTime(user);

    await user.click(button('11:30'));

    const times = within(screen.getByRole('list', { name: '' })).getAllByRole('button');
    expect(times.map((item) => item.textContent)).toEqual(['10:00', '11:30', '15:00']);
    expect(times.map((item) => item.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  });

  it('forgets time and guide when the day changes', async () => {
    const user = await open();
    await chooseVisit(user);

    await user.click(day(13));
    await user.click(day(12));

    expect(button('10:00')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });
});

describe('the question the page opens with', () => {
  const calendar = () => screen.queryByRole('heading', { level: 2, name: 'January 2027' });
  const sentence = 'School groups and groups of more than 16 people book by contacting the museum.';

  it('asks who is coming, with visitors already chosen', async () => {
    start();

    expect(await screen.findByRole('radio', { name: 'Visitors Up to 16 people' })).toBeChecked();
    expect(title()).toHaveTextContent('Who are you?');
    expect(title()).not.toHaveAccessibleDescription();
    expect(screen.getByRole('group', { name: 'Who are you?' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toEqual([
      answer(/^Visitors/),
      answer(/^Residents of Corigliano-Rossano Reduced ticket$/),
      answer(/^School or large group School groups, or more than 16 people$/),
    ]);
    expect(calendar()).not.toBeInTheDocument();
  });

  it('can be answered without the limits of a group, with no number made up', async () => {
    fetchTariffsMock.mockResolvedValue({ status: 'unavailable' });
    const user = start();
    await act(async () => {});

    expect(answer(/^Visitors Individuals and small groups$/)).toBeChecked();
    await user.click(answer(/^School or large group Book by contacting the museum$/));
    await user.click(button('Continue'));

    expect(screen.getByText('School groups and large groups book by contacting the museum.')).toBeInTheDocument();
  });

  it.each([/^Visitors/, /^Residents/])('opens the calendar for %s', async (who) => {
    await open(who);

    expect(calendar()).toBeInTheDocument();
    expect(title()).toHaveTextContent('When would you like to visit?');
    expect(title()).toHaveFocus();
  });

  it('gives schools and large groups the contacts only, and a way back', async () => {
    const user = start();
    await screen.findByRole('radio', { name: /or more than 16 people/ });

    await answerAs(user, /^School or large group/);

    expect(title()).toHaveTextContent('School or large group');
    expect(title()).toHaveFocus();
    expect(screen.getByText(sentence)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+39 0983 525263' })).toHaveAttribute('href', 'tel:+390983525263');
    expect(screen.getByRole('link', { name: '+39 340 4759406' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'info@museocodexrossano.it' })).toBeInTheDocument();
    expect(calendar()).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();

    await user.click(button('Back'));

    expect(title()).toHaveTextContent('Who are you?');
    expect(answer(/^School or large group/)).toBeChecked();
  });

  it('can be answered again without losing day, time, guide, people, data or the request', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'unknown' });
    const user = await toPayment();
    await user.click(button('Pay and confirm'));
    await user.click(button('Back'));
    await user.click(button('Back'));
    await user.click(button('Back'));
    await answerAs(user, /^School or large group/);
    await user.click(button('Back'));

    await answerAs(user, /^Residents/);

    expect(day(12)).toHaveAttribute('aria-pressed', 'true');
    expect(button('10:00')).toHaveAttribute('aria-pressed', 'true');
    expect(guide()).toBeChecked();
    await user.click(button('Continue'));
    expect(field('Reduced for residents')).toHaveValue('4');
    await user.click(button('Continue'));
    expect(field('Email')).toHaveValue('anna@example.com');
    await user.click(button('Pay and confirm'));
    expect(sentRequest(1)).toEqual(sentRequest(0));
  });
});

describe('the rates shown', () => {
  const rates = () => screen.getAllByRole('textbox').map((item) => (item as HTMLInputElement).labels![0].textContent);
  const otherRates = () => button('Other rates');
  const children = 'Children under 7';
  const disability = 'People with a disability over 74% and their companions';

  async function participantsOf(who: RegExp) {
    const user = await open(who);
    await chooseTime(user);
    await user.click(button('Continue'));
    await screen.findByRole('button', { name: 'Other rates' });
    return user;
  }

  it('are the full one first for visitors, with the reduced one behind a button', async () => {
    const user = await participantsOf(/^Visitors/);
    expect(rates()).toEqual(['Full price', 'Young people', children, disability]);
    expect(otherRates()).toHaveAttribute('aria-expanded', 'false');

    await user.click(otherRates());

    expect(otherRates()).toHaveAttribute('aria-expanded', 'true');
    expect(rates()).toEqual(['Full price', 'Young people', children, disability, 'Reduced']);
    expect(field('Reduced')).toHaveAccessibleDescription(/For residents of Corigliano-Rossano; AMEI/);

    await user.click(otherRates());

    expect(rates()).toEqual(['Full price', 'Young people', children, disability]);
  });

  it('are the reduced one first for residents, with the full one behind the button', async () => {
    const user = await participantsOf(/^Residents/);
    expect(rates()).toEqual(['Reduced for residents', 'Young people', children, disability]);
    expect(field('Reduced for residents')).toHaveAccessibleDescription(/^€5 per person/);

    await user.click(otherRates());

    expect(rates()).toEqual(['Reduced for residents', 'Young people', children, disability, 'Full price']);
  });

  it('do not tell residents who has the reduced one: they have just said that they are', async () => {
    await participantsOf(/^Residents/);

    expect(field('Reduced for residents')).toHaveAccessibleDescription('€5 per person');
    expect(screen.queryByText(/AMEI/)).not.toBeInTheDocument();
  });

  it('tell visitors who has the reduced one, next to it', async () => {
    const user = await participantsOf(/^Visitors/);

    await user.click(otherRates());

    expect(field('Reduced')).toHaveAccessibleDescription(
      '€5 per person For residents of Corigliano-Rossano; AMEI, FAI and ICOM members; clergy and seminarians; law enforcement officers and journalists off duty.',
    );
  });

  it('keep the one with people in sight, also closed, and add up all of them', async () => {
    const user = await participantsOf(/^Residents/);
    await user.type(field('Reduced for residents'), '2');
    await user.click(otherRates());
    await user.type(field('Full price'), '1');

    await user.click(otherRates());

    expect(field('Full price')).toHaveValue('1');
    expect(screen.getByText('Total · 3 people').parentElement).toHaveTextContent('€17');
    // The row is in sight: the button says so, and that it cannot close it.
    expect(otherRates()).toHaveAttribute('aria-expanded', 'true');
    expect(otherRates()).toHaveAttribute('aria-disabled', 'true');
    await user.click(button('Remove: Full price'));
    expect(otherRates()).toHaveAttribute('aria-disabled', 'false');
    await user.click(otherRates());
    expect(screen.queryByRole('textbox', { name: 'Full price' })).not.toBeInTheDocument();
  });

  it('do not take away the field while it is typed again', async () => {
    const user = await participantsOf(/^Visitors/);
    await user.click(otherRates());
    await user.type(field('Reduced'), '2');
    await user.click(button('Back'));
    await user.click(button('Continue'));

    await user.clear(field('Reduced'));
    await user.type(field('Reduced'), '3');

    expect(field('Reduced')).toHaveValue('3');
  });

  it('keep the people typed when the answer changes', async () => {
    const user = await participantsOf(/^Residents/);
    await user.type(field('Reduced for residents'), '2');
    await user.click(button('Back'));
    await user.click(button('Back'));

    await answerAs(user);
    await user.click(button('Continue'));

    expect(rates()).toEqual(['Full price', 'Young people', children, disability, 'Reduced']);
    expect(field('Reduced')).toHaveValue('2');
  });

  it('send to the museum who is above the maximum, not who is below the minimum', async () => {
    const user = await participantsOf(/^Visitors/);
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(guide());
    await user.click(button('Continue'));
    await user.type(field('Full price'), '3');
    await user.click(button('Continue'));
    expect(alerts()).not.toContain('contact the museum');

    await user.type(field('Full price'), '17');

    expect(alerts()).toContain('People chosen: 17. For larger groups, contact the museum.');
  });
});

describe('the choice of the guide', () => {
  const choice = () => screen.getByRole('group', { name: 'Would you like a guide?' });

  it('appears after the time, with no guide already chosen', async () => {
    const user = await open();
    await user.click(day(12));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();

    await user.click(button('10:00'));

    expect(noGuide()).toBeChecked();
    expect(choice()).toHaveAccessibleDescription('Optional, €5 more per person.');
  });

  it('lists the free guides of the time, by name, with the language in words and as a flag', async () => {
    const user = await open();

    await chooseTime(user);

    const names = within(choice()).getAllByRole('radio').slice(1);
    expect(names).toEqual([guide('Italian'), guide('English'), radio('Paola Tour in Spanish')]);
    const flags = Array.from(choice().querySelectorAll('svg'));
    expect(flags.map((flag) => flag.getAttribute('data-flag'))).toEqual(['it', 'en', 'es']);
    expect(flags.map((flag) => flag.getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true']);
  });

  it('takes one guide in one language, also from the keyboard', async () => {
    const user = await open();
    await chooseTime(user);

    noGuide().focus();
    await user.keyboard('{ArrowDown}');
    expect(guide('Italian')).toBeChecked();
    await user.click(screen.getByText('Tour in Spanish'));

    expect(radio('Paola Tour in Spanish')).toBeChecked();
    expect(guide('Italian')).not.toBeChecked();
  });

  it('forgets the guide when the time changes', async () => {
    const user = await open();
    await chooseVisit(user);

    await user.click(button('11:30'));
    await user.click(button('10:00'));

    expect(noGuide()).toBeChecked();
  });

  it('keeps the guide when the same time is pressed again', async () => {
    const user = await open();
    await chooseVisit(user);

    await user.click(button('10:00'));

    expect(guide()).toBeChecked();
  });

  it('says when no guide is free, and the time can be booked all the same', async () => {
    const user = await open();

    await chooseTime(user, '15:00');

    expect(within(choice()).getAllByRole('radio')).toEqual([noGuide()]);
    expect(within(choice()).getByText('No guides are free at this time.')).toBeInTheDocument();
    await user.click(button('Continue'));
    expect(title()).toHaveTextContent('Who is coming?');
  });

  it('says it is optional, with no price, when the prices cannot be read', async () => {
    fetchTariffsMock.mockResolvedValue({ status: 'unavailable' });
    const user = await open();

    await chooseTime(user);

    expect(choice()).toHaveAccessibleDescription('Optional.');
  });
});

describe('a visit without a guide', () => {
  async function toTickets() {
    const user = await open();
    await chooseTime(user);
    await user.click(button('Continue'));
    await openReduced(user);
    return user;
  }

  async function book(user: UserEvent) {
    await user.type(field('Reduced'), '2');
    await user.click(button('Continue'));
    await fillContact(user);
    await user.click(button('Pay and confirm'));
  }

  it('asks for the tickets only, from one person', async () => {
    const user = await toTickets();

    expect(screen.getByText('Ticket price per person.')).toBeInTheDocument();
    expect(screen.getByText('A group has from 1 to 16 people.')).toBeInTheDocument();
    expect(field('People with a disability over 74% and their companions')).toHaveAccessibleDescription('Free');
    await user.type(field('Reduced'), '2');
    expect(screen.getByText('Total · 2 people').parentElement).toHaveTextContent('€10');
    expect(screen.queryByText(/^Guide ·/)).not.toBeInTheDocument();
  });

  it('keeps the maximum of a group', async () => {
    const user = await toTickets();

    await user.type(field('Reduced'), '17');

    expect(alerts()).toContain('from 1 to 16 people. People chosen: 17.');
  });

  it('sends no guide and no language, and says so before and after paying', async () => {
    createBookingMock.mockResolvedValue({
      ...confirmed,
      booking: { ...confirmed.booking, participants: 2, total: 1000, language: null, guideName: null },
    });
    const user = await toTickets();
    await user.type(field('Reduced'), '2');
    await user.click(button('Continue'));
    const visit = screen.getByRole('region', { name: 'Your visit' });
    expect(visit).toHaveTextContent('GuideWithout a guidePeople2');
    // No language of a guide, in brackets or elsewhere.
    expect(visit).not.toHaveTextContent(/English|Italian/);
    await fillContact(user);

    await user.click(button('Pay and confirm'));

    expect(sentRequest(0)).not.toHaveProperty('guideId');
    expect(sentRequest(0)).not.toHaveProperty('language');
    expect(sentRequest(0).total).toBe(1000);
    expect(title()).toHaveTextContent('Booking confirmed');
    expect(screen.getByText('Guide').nextSibling).toHaveTextContent('Without a guide');
    expect(screen.queryByText(/English\)|Italian\)/)).not.toBeInTheDocument();
  });

  it('can be chosen again after a guide', async () => {
    const user = await open();
    await chooseVisit(user);
    await user.click(noGuide());
    await user.click(button('Continue'));
    await openReduced(user);

    await book(user);

    expect(sentRequest(0)).not.toHaveProperty('guideId');
  });
});

describe('the participants', () => {
  it('moves the focus to the title of the step', async () => {
    const user = await open();
    await chooseVisit(user);
    await user.click(button('Continue'));

    expect(title()).toHaveTextContent('Who is coming?');
    expect(title()).toHaveFocus();
    expect(title()).toHaveAccessibleDescription('Step 2 of 3 · Participants');
  });

  it('shows the five tariffs with their price, the guide fee and the limits', async () => {
    await toParticipants();

    expect(screen.getAllByRole('textbox')).toHaveLength(5);
    expect(field('Reduced')).toHaveAccessibleDescription(
      '€5 per person For residents of Corigliano-Rossano; AMEI, FAI and ICOM members; clergy and seminarians; law enforcement officers and journalists off duty.',
    );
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
    await user.type(field('Reduced'), '12');

    expect(field('Full price')).toHaveValue('1');
    expect(field('Reduced')).toHaveValue('12');
    expect(screen.getByText('Total · 13 people').parentElement).toHaveTextContent('€132');
  });

  it('does not go below zero', async () => {
    const user = await toParticipants();

    await user.click(button('Remove: Full price'));

    expect(field('Full price')).toHaveValue('0');
    expect(button('Remove: Full price')).toHaveAttribute('aria-disabled', 'true');
  });

  it('does not go on with a group too small, and says why', async () => {
    const user = await toParticipants();
    await user.type(field('Reduced'), '3');
    expect(alerts()).toBe('');

    await user.click(button('Continue'));

    expect(alerts()).toBe('The group must have from 4 to 16 people. People chosen: 3.');
    expect(title()).toHaveTextContent('Who is coming?');
  });

  it('says at once that a group is too big', async () => {
    const user = await toParticipants();

    await user.type(field('Reduced'), '17');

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
    expect(guide()).toBeChecked();
    expect(title()).toHaveFocus();
    await user.click(button('Continue'));
    expect(field('Reduced')).toHaveValue('4');
    await user.click(button('Continue'));

    expect(field('Full name')).toHaveValue('Anna');
  });
});

describe('the contact and the payment', () => {
  it('shows what is being booked, with no box to accept', async () => {
    await toContact();

    expect(screen.getByRole('region', { name: 'Your visit' })).toHaveTextContent(
      /DayTuesday 12 January.*Time10:00.*GuideMaria \(English\)People4.*€40/,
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
      guideId: 7,
      language: 'en',
      participants: { reduced: 4 },
      contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
      total: 4000,
      pageLanguage: 'en',
    });
    expect(title()).toHaveTextContent('Booking confirmed');
    expect(title()).toHaveFocus();
    expect(screen.getByText('Guide').nextSibling).toHaveTextContent('Maria (English)');
    expect(screen.getByText('Total paid').nextSibling).toHaveTextContent('€40');
    expect(screen.queryByRole('heading', { name: 'To change or cancel, contact the museum' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '+39 0983 525263' })).not.toBeInTheDocument();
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

  it('goes back to the times, read again, when the time is gone, keeping the rest', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'SLOT_NOT_AVAILABLE' });
    const user = await toPayment();
    fetchSlotsMock.mockResolvedValue(bookable(['11:30', maria('en')]));

    await user.click(button('Pay and confirm'));

    expect(title()).toHaveTextContent('When would you like to visit?');
    expect(title()).toHaveFocus();
    expect(alerts()).toContain('The time you chose is no longer available.');
    expect(await screen.findByRole('button', { name: '11:30' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: '10:00' })).not.toBeInTheDocument();
    await user.click(button('Continue'));
    expect(alerts()).toContain('Choose a time to continue.');
    await user.click(button('11:30'));
    await user.click(button('Continue'));
    await user.click(button('Continue'));
    expect(field('Email')).toHaveValue('anna@example.com');
    expect(screen.queryByText(/no longer available/)).not.toBeInTheDocument();
  });

  it('forgets the time after the refusal, also when it is read again', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'SLOT_NOT_AVAILABLE' });
    const user = await toPayment();

    await user.click(button('Pay and confirm'));

    expect(await screen.findByRole('button', { name: '10:00' })).toHaveAttribute('aria-pressed', 'false');
  });

  // Also when the guide is read again as free: the visitor has been told that it is not.
  it.each([
    ['gone', bookable(['10:00', paola])],
    ['still listed', slots],
  ])('goes back with no guide, keeping day, time and the rest, when the guide is %s', async (_case, left) => {
    createBookingMock.mockResolvedValueOnce({ status: 'GUIDE_NOT_AVAILABLE' });
    const user = await toPayment();
    fetchSlotsMock.mockResolvedValue(left);

    await user.click(button('Pay and confirm'));

    expect(title()).toHaveTextContent('When would you like to visit?');
    expect(title()).toHaveFocus();
    expect(alerts()).toBe(
      'The guide you chose is no longer available. Choose another one or continue without a guide.',
    );
    expect(await screen.findByRole('button', { name: '10:00' })).toHaveAttribute('aria-pressed', 'true');
    expect(noGuide()).toBeChecked();
    expect(fetchSlotsMock).toHaveBeenCalledTimes(2);
    await user.click(button('Continue'));
    expect(field('Reduced')).toHaveValue('4');
    await user.click(button('Continue'));
    expect(field('Email')).toHaveValue('anna@example.com');
    await user.click(button('Pay and confirm'));
    expect(sentRequest(1)).not.toHaveProperty('guideId');
    expect(sentRequest(1).requestId).not.toBe(sentRequest(0).requestId);
  });

  it('sends the guide and the language chosen, and shows them', async () => {
    const user = await open();
    await chooseVisit(user, 'Italian');
    await user.click(button('Continue'));
    await user.type(await openReduced(user), '4');
    await user.click(button('Continue'));
    expect(screen.getByRole('region', { name: 'Your visit' })).toHaveTextContent('GuideMaria (Italian)People4');
    await fillContact(user);

    await user.click(button('Pay and confirm'));

    expect(sentRequest(0)).toMatchObject({ guideId: 7, language: 'it' });
  });

  it('says next to every total that VAT is included', async () => {
    const user = await toParticipants();
    expect(screen.getByText(/^Total ·/).parentElement).toHaveTextContent('€0VAT included');
    await user.type(field('Reduced'), '4');
    await user.click(button('Continue'));
    expect(screen.getByRole('region', { name: 'Your visit' })).toHaveTextContent('€40VAT included');
    await fillContact(user);

    await user.click(button('Pay and confirm'));

    expect(screen.getByText('Total paid').nextSibling).toHaveTextContent('€40 · VAT included');
  });

  it('shows the new total and asks to confirm again when the prices have changed', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'TOTAL_CHANGED' });
    const user = await toPayment();
    fetchTariffsMock.mockResolvedValue({ status: 'ok', data: tariffList(600) });

    await user.click(button('Pay and confirm'));

    expect(alerts()).toContain('the total is now €44');
    expect(createBookingMock).toHaveBeenCalledTimes(1);
    await user.click(button('Pay and confirm'));
    expect(sentRequest(1).total).toBe(4400);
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
    fetchTariffsMock.mockResolvedValue({ status: 'ok', data: tariffList(500, 6) });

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
  it('says that an email may arrive, after the download, without the contacts', async () => {
    const user = await toPayment();

    await user.click(button('Pay and confirm'));

    const line = screen.getByText(
      'You will also receive an email with the PDF. It may end up in your spam folder or not arrive: download the QR code now.',
    );
    expect(button('Download the QR code as a PDF').compareDocumentPosition(line)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByRole('heading', { name: 'To change or cancel, contact the museum' })).not.toBeInTheDocument();
  });
});

// After the refusal the times are read again, and they may be very different.
describe('the calendar read again', () => {
  /** One visit on each of the days given. */
  const visitsOn = (...open: string[]) => ({
    status: 'ok' as const,
    data: open.map((date) => ({ day: date, slots: [{ start: '10:00', guides: [maria('en')] }] })),
  });
  const monthTitle = () => screen.getByRole('heading', { level: 2, name: / 2027$/ });

  async function refusedInFebruary(left: ReturnType<typeof visitsOn>) {
    createBookingMock.mockResolvedValueOnce({ status: 'SLOT_NOT_AVAILABLE' });
    fetchSlotsMock.mockResolvedValue(visitsOn('2027-01-12', '2027-02-02', '2027-02-03'));
    const user = await open();
    await user.click(button('Next month'));
    await user.click(screen.getByRole('button', { name: /2 February 2027$/ }));
    await user.click(button('10:00'));
    await user.click(guide());
    await user.click(button('Continue'));
    await user.type(await openReduced(user), '4');
    await user.click(button('Continue'));
    await fillContact(user);
    fetchSlotsMock.mockResolvedValue(left);
    await user.click(button('Pay and confirm'));
  }

  it('keeps the month, with no day chosen, when the chosen day is gone', async () => {
    await refusedInFebruary(visitsOn('2027-01-12', '2027-02-03'));

    expect(await screen.findByRole('button', { name: /3 February 2027$/ })).toHaveAttribute('aria-pressed', 'false');
    expect(monthTitle()).toHaveTextContent('February 2027');
    expect(screen.getByText('Choose a day to see the times.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('opens on a month with visits when the chosen one is no longer there', async () => {
    await refusedInFebruary(visitsOn('2027-03-09'));

    expect(await screen.findByRole('button', { name: /9 March 2027$/ })).toBeEnabled();
    expect(monthTitle()).toHaveTextContent('March 2027');
  });

  it('says that there are no visits, with the contacts, when none is left', async () => {
    await refusedInFebruary({
      status: 'ok',
      data: ['2027-01-12', '2027-02-02'].map((date) => ({ day: date, slots: [] })),
    });

    expect(await screen.findByText(/There are no visits available/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Contact the museum' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
  });
});

describe('the seats left of a time', () => {
  const withSeats = (seatsLeft: number) => ({
    status: 'ok' as const,
    data: [
      {
        day: '2027-01-12',
        slots: [
          { start: '10:00', guides: [maria('en')], seatsLeft },
          { start: '11:30', guides: [] },
        ],
      },
    ],
  });
  const seats = 'Reduce the group, or go back and choose another time.';

  async function toPeople(seatsLeft: number) {
    fetchSlotsMock.mockResolvedValue(withSeats(seatsLeft));
    const user = await open();
    await user.click(day(12));
    await user.click(button(`10:00 ${seatsLeft} ${seatsLeft === 1 ? 'place' : 'places'} left`));
    await user.click(button('Continue'));
    await openReduced(user);
    return user;
  }

  it('are said inside the button of the time, only when the server sends them', async () => {
    fetchSlotsMock.mockResolvedValue(withSeats(3));
    const user = await open();

    await user.click(day(12));

    expect(button('10:00 3 places left')).toHaveTextContent('3 places left');
    expect(button('11:30')).toHaveTextContent(/^11:30$/);
    await user.click(button('10:00 3 places left'));
    expect(button('10:00 3 places left')).toHaveAttribute('aria-pressed', 'true');
  });

  it('are said in the singular for one', async () => {
    fetchSlotsMock.mockResolvedValue(withSeats(1));
    const user = await open();

    await user.click(day(12));

    expect(button('10:00 1 place left')).toBeInTheDocument();
  });

  it('stop a larger group at once, and it can choose another time without losing anything', async () => {
    const user = await toPeople(3);

    await user.type(field('Reduced'), '4');

    expect(alerts()).toBe(`3 places left. ${seats}`);
    await user.click(button('Continue'));
    expect(title()).toHaveTextContent('Who is coming?');

    await user.click(button('Back'));
    await user.click(button('11:30'));
    await user.click(button('Continue'));
    expect(field('Reduced')).toHaveValue('4');
    expect(alerts()).toBe('');
  });

  it('let a group that fits go on', async () => {
    const user = await toPeople(3);

    await user.type(field('Reduced'), '3');
    await user.click(button('Continue'));

    expect(title()).toHaveTextContent('Your details');
  });

  it('are not said to who is above the maximum of a group', async () => {
    const user = await toPeople(3);

    await user.type(field('Reduced'), '17');

    expect(alerts()).toContain('For larger groups, contact the museum.');
    expect(alerts()).not.toContain(seats);
  });

  it('send back to the times, read again, when they ran out before paying', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'NOT_ENOUGH_SEATS' });
    const user = await toPayment();
    fetchSlotsMock.mockResolvedValue(withSeats(2));

    await user.click(button('Pay and confirm'));

    expect(title()).toHaveTextContent('When would you like to visit?');
    expect(alerts()).toContain('The time you chose no longer has places for the whole group. Please choose another one.');
    expect(await screen.findByRole('button', { name: '10:00 2 places left' })).toHaveAttribute('aria-pressed', 'false');
    await user.click(button('11:30'));
    await user.click(button('Continue'));
    expect(field('Reduced')).toHaveValue('4');
    await user.click(button('Continue'));
    expect(field('Email')).toHaveValue('anna@example.com');
  });
});

describe('a booking cancelled by the museum', () => {
  const phone = () => screen.queryByRole('link', { name: '+39 0983 525263' });

  async function payCancelled() {
    createBookingMock.mockResolvedValueOnce({ status: 'BOOKING_CANCELLED' });
    const user = await toPayment();
    await user.click(button('Pay and confirm'));
    return user;
  }

  it('says it on the details, keeping them, with the contacts of the museum below', async () => {
    await payCancelled();

    expect(title()).toHaveTextContent('Your details');
    expect(alerts()).toBe('This booking has been cancelled by the museum. Please contact the museum for information.');
    expect(phone()).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'info@museocodexrossano.it' })).toBeInTheDocument();
    expect(screen.getByText(/cancelled by the museum/).compareDocumentPosition(phone()!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(field('Full name')).toHaveValue('Anna Prova');
    expect(field('Email')).toHaveValue('anna@example.com');
    expect(field('Phone')).toHaveValue('+39 000 0000000');
  });

  it('sends a new request when asked again, even with nothing changed', async () => {
    const user = await payCancelled();

    await user.click(button('Pay and confirm'));

    expect(sentRequest(1)).toEqual({ ...sentRequest(0), requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) });
    expect(sentRequest(1).requestId).not.toBe(sentRequest(0).requestId);
    expect(title()).toHaveTextContent('Booking confirmed');
  });

  it('shows no contacts on the details otherwise', async () => {
    createBookingMock.mockResolvedValueOnce({ status: 'rejected' });
    const user = await toPayment();

    await user.click(button('Pay and confirm'));

    expect(phone()).not.toBeInTheDocument();
  });
});
