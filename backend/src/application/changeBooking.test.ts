import { Admin } from '../domain/access';
import {
  BookingCancelled,
  BookingNotFound,
  GroupSizeOutOfLimits,
  GuideNotAvailable,
  NotEnoughSeats,
  SlotNotAvailable,
  TotalChanged,
} from '../domain/bookings';
import { INITIAL_CALENDAR } from '../domain/calendar';
import type { Guide } from '../domain/guides';
import { INITIAL_PRICES_AND_LIMITS, type PricesAndLimits } from '../domain/pricesAndLimits';
import { INITIAL_PRICES, priceBooking } from '../domain/pricing';
import type { BookingEdits, EditableBooking } from '../ports/bookingChanges';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';
import { type BookingAmendment, changeBooking } from './changeBooking';

/** Tuesday 12 January 2027, 09:00 in Rossano. */
const NOW = () => new Date('2027-01-12T08:00:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const guide: Guide = {
  id: 7,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => ['10:00', '11:30'].map((start) => ({ weekday, start }))),
  absences: [],
};

/** Wednesday 13 at 10:00, three full tickets with the guide, at the initial prices. */
const saved: EditableBooking = {
  day: '2027-01-13',
  start: '10:00',
  cancelled: false,
  guideId: 7,
  language: 'it',
  lines: priceBooking({ full: 3 }, INITIAL_PRICES),
};

const contact = { name: 'Anna Prova', email: '', phone: '+39 000 0000000' };

/** The saved booking as it is, with another phone. */
const unchanged: BookingAmendment = {
  day: saved.day,
  start: saved.start,
  guideId: 7,
  language: 'it',
  participants: { full: 3 },
  contact: { ...contact, phone: '+39 111 1111111' },
  total: 3600,
};

/** One more full ticket: 4 × (7 + 5) euro. */
const bigger: BookingAmendment = { ...unchanged, participants: { full: 4 }, total: 4800 };

interface Data {
  booking?: EditableBooking;
  /** What the confirmed bookings take, the one being changed included. */
  booked?: { day?: string; start?: string; guideId: number | null; people: number }[];
  configuration?: Partial<PricesAndLimits>;
  guides?: Guide[];
}

function setup({ booking = saved, booked, configuration, guides = [guide] }: Data = {}) {
  const edits: jest.Mocked<BookingEdits> = {
    findById: jest.fn(async (id) => (id === 41 ? booking : undefined)),
    update: jest.fn(),
  };
  const taken = booked ?? [{ guideId: booking.guideId, people: 3 }];
  const stores = {
    edits,
    bookings: {
      findConfirmed: jest.fn(async (day: string) =>
        taken.map((visit) => ({ day: booking.day, start: booking.start, ...visit })).filter((visit) => visit.day === day),
      ),
    },
    calendar: { getSettings: async () => INITIAL_CALENDAR, findDays: async () => [] },
    guides: { findAll: async () => guides },
    // The prices of today are not those of the booking.
    pricesAndLimits: {
      get: async () => ({
        ...INITIAL_PRICES_AND_LIMITS,
        prices: { full: 9900, reduced: 9900, youth: 9900, school: 9900, guideFee: 9900 },
        ...configuration,
      }),
    },
  } as unknown as ChangeStores;
  const inTransaction: InTransaction<ChangeStores> = (work) => work(stores);
  const change = (amendment: BookingAmendment, sizeConfirmed = false, id = 41) =>
    changeBooking(admin, inTransaction, id, amendment, sizeConfirmed, NOW);
  return { change, edits };
}

describe('changeBooking', () => {
  it('saves the new people at the prices of the booking', async () => {
    const { change, edits } = setup();

    await change(bigger);

    expect(edits.update).toHaveBeenCalledWith(41, {
      day: '2027-01-13',
      start: '10:00',
      guideId: 7,
      language: 'it',
      contact: bigger.contact,
      lines: priceBooking({ full: 4 }, INITIAL_PRICES),
      total: 4800,
    });
  });

  it('gives the previous total and the new one', async () => {
    await expect(setup().change(bigger)).resolves.toEqual({ previousTotal: 3600, total: 4800 });
  });

  it.each([
    ['the total of the current prices', { total: 79200 }],
    ['another total, with nothing of the visit changed', { participants: { full: 3 }, total: 1 }],
  ])('refuses %s', async (_case, part) => {
    const { change, edits } = setup();

    await expect(change({ ...bigger, ...part })).rejects.toThrow(TotalChanged);
    expect(edits.update).not.toHaveBeenCalled();
  });

  it('removes the guide, and the total no longer counts the fee', async () => {
    const { change, edits } = setup();

    await change({ ...unchanged, guideId: undefined, language: undefined, total: 2100 });

    expect(edits.update).toHaveBeenCalledWith(41, expect.objectContaining({ guideId: null, language: null, total: 2100 }));
  });

  it('adds a guide, at the fee saved in the booking', async () => {
    const { change, edits } = setup({ booking: { ...saved, guideId: null, language: null } });

    await change(unchanged);

    expect(edits.update).toHaveBeenCalledWith(41, expect.objectContaining({ guideId: 7, language: 'it', total: 3600 }));
  });

  // Capacity 10, 6 of others: the 3 of the booking are not counted twice.
  it('does not count the booking itself in the seats', async () => {
    const data = { configuration: { slotCapacity: 10 }, booked: [{ guideId: 7, people: 3 }, { guideId: null, people: 6 }] };

    await expect(setup(data).change(bigger)).resolves.toMatchObject({ total: 4800 });
    await expect(
      setup(data).change({ ...unchanged, participants: { full: 5 }, total: 6000 }, true),
    ).rejects.toThrow(NotEnoughSeats);
  });

  it('does not count the booking itself for the guide nor among the simultaneous visits', async () => {
    const { change } = setup({ configuration: { maxSimultaneousVisits: 1 } });

    await expect(change(bigger)).resolves.toMatchObject({ total: 4800 });
  });

  it('refuses a guide busy in the new slot, even with the confirmation', async () => {
    const booked = [{ guideId: 7, people: 3 }, { start: '11:30', guideId: 7, people: 2 }];

    await expect(setup({ booked }).change({ ...unchanged, start: '11:30' }, true)).rejects.toThrow(GuideNotAvailable);
  });

  it('asks to confirm a group outside the limits', async () => {
    const data = { configuration: { groupLimits: { min: 1, max: 3 } } };

    await expect(setup(data).change(bigger)).rejects.toThrow(GroupSizeOutOfLimits);
    await expect(setup(data).change(bigger, true)).resolves.toMatchObject({ total: 4800 });
  });

  it('asks to confirm a guided group changed to fewer than the minimum', async () => {
    const data = { configuration: { groupLimits: { min: 3, max: 16 } } };
    const smaller = { ...unchanged, participants: { full: 2 }, total: 2400 };

    await expect(setup(data).change(smaller)).rejects.toThrow(GroupSizeOutOfLimits);
    await expect(setup(data).change(smaller, true)).resolves.toMatchObject({ total: 2400 });
  });

  it('saves a correction of the contact when the visit could no longer be booked', async () => {
    const { change, edits } = setup({
      booking: { ...saved, day: '2027-01-11' },
      configuration: { slotCapacity: 1, groupLimits: { min: 10, max: 11 }, maxSimultaneousVisits: 0 },
      guides: [{ ...guide, active: false }],
    });

    await change({ ...unchanged, day: '2027-01-11' });

    expect(edits.update).toHaveBeenCalledWith(
      41,
      expect.objectContaining({ contact: unchanged.contact, lines: saved.lines, total: 3600 }),
    );
  });

  it('moves a visit gone by to a time to come', async () => {
    const { change, edits } = setup({ booking: { ...saved, day: '2027-01-11' } });

    await change(unchanged);

    expect(edits.update).toHaveBeenCalledWith(41, expect.objectContaining({ day: '2027-01-13' }));
  });

  it.each([
    ['other people in a visit gone by', '2027-01-11', { ...bigger, day: '2027-01-11' }],
    ['no guide in a visit gone by', '2027-01-11', { ...unchanged, day: '2027-01-11', guideId: undefined, language: undefined, total: 2100 }],
    ['a move to a day gone by', '2027-01-13', { ...unchanged, day: '2027-01-11' }],
    ['a move to a time already begun', '2027-01-13', { ...unchanged, day: '2027-01-12', start: '09:00' }],
  ])('refuses %s', async (_case, day, amendment: BookingAmendment) => {
    const { change, edits } = setup({ booking: { ...saved, day } });

    await expect(change(amendment, true)).rejects.toThrow(SlotNotAvailable);
    expect(edits.update).not.toHaveBeenCalled();
  });

  it('refuses a cancelled booking', async () => {
    const { change, edits } = setup({ booking: { ...saved, cancelled: true } });

    await expect(change(unchanged)).rejects.toThrow(BookingCancelled);
    expect(edits.update).not.toHaveBeenCalled();
  });

  it('refuses a number that no booking has', async () => {
    await expect(setup().change(unchanged, false, 999)).rejects.toThrow(BookingNotFound);
  });
});
