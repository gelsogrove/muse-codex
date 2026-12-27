import { Admin } from '../domain/access';
import {
  type BookedVisit,
  type GuidedVisit,
  NoOtherGuide,
  ReassignmentsNotConfirmed,
  type SeenReassignment,
} from '../domain/bookings';
import { type Guide, type GuideDetails, GuideNotFound } from '../domain/guides';
import type { BookingReassignments } from '../ports/bookingChanges';
import type { BookingStore } from '../ports/bookingStore';
import type { GuideStore } from '../ports/guideStore';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';
import { changeGuide } from './changeGuide';
import { setGuideActive } from './setGuideActive';
import { updateGuide } from './updateGuide';

/** Tuesday 12 January 2027, 10:00 in Rossano. */
const NOW = () => new Date('2027-01-12T09:00:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const details: GuideDetails = {
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '333 1234567',
  email: 'maria@example.com',
  languages: ['it', 'en'],
  availability: [
    { weekday: 2, start: '10:00' },
    { weekday: 2, start: '11:30' },
  ],
  absences: [],
};

const maria: Guide = { ...details, id: 3, active: true };
const luca: Guide = { ...details, id: 7, firstName: 'Luca', lastName: 'Toscano', active: true };

/** Tuesday 19 January 2027. */
const booked = (bookingId: number, day = '2027-01-19', start = '10:00'): GuidedVisit => ({
  bookingId,
  day,
  start,
  language: 'it',
  contactName: 'Anna Verdi',
});

const seen = (bookingId: number, day = '2027-01-19', start = '10:00', guideId = 7): SeenReassignment => ({
  bookingId,
  day,
  start,
  guideId,
});

interface Data {
  /** The confirmed bookings of guide 3, as the store gives them. */
  visits?: GuidedVisit[];
  guides?: Guide[];
  /** What the others take. */
  others?: BookedVisit[];
}

/** Stores in memory, reachable only inside the transaction: nothing is read or written outside it. */
function setup({ visits = [], guides: initial = [maria, luca], others = [] }: Data = {}) {
  let guides = initial;
  const replace = (id: number, fields: Partial<Guide>) => {
    const found = guides.some((guide) => guide.id === id);
    guides = guides.map((guide) => (guide.id === id ? { ...guide, ...fields } : guide));
    return found;
  };
  const guideStore: GuideStore = {
    findAll: jest.fn(async () => guides),
    create: jest.fn(),
    update: jest.fn(async (id, fields) => replace(id, fields)),
    setActive: jest.fn(async (id, active) => replace(id, { active })),
  };
  const reassignments: jest.Mocked<BookingReassignments> = {
    findByGuide: jest.fn(async (guideId, fromDay) =>
      guideId === 3 ? visits.filter(({ day }) => day >= fromDay) : [],
    ),
    setGuide: jest.fn(),
  };
  const bookings = {
    findConfirmed: jest.fn(async () => [
      ...visits.map(({ day, start }) => ({ day, start, guideId: 3, people: 3 })),
      ...others,
    ]),
  } as unknown as jest.Mocked<BookingStore>;
  // What the work has thrown would undo it: the transaction reports whether it went through.
  const outcome = jest.fn();
  const inTransaction: InTransaction<ChangeStores> = async (work) => {
    const result = await work({ bookings, guides: guideStore, reassignments } as unknown as ChangeStores);
    outcome('committed');
    return result;
  };
  const deactivate = (confirmed: SeenReassignment[] = [], id = 3) =>
    changeGuide(admin, inTransaction, id, (store) => setGuideActive(admin, store, id, false), confirmed, NOW);
  const save = (change: Partial<GuideDetails>, confirmed: SeenReassignment[] = [], id = 3) =>
    changeGuide(
      admin,
      inTransaction,
      id,
      (store) => updateGuide(admin, store, id, { ...details, ...change }),
      confirmed,
      NOW,
    );
  return { deactivate, save, reassignments, bookings, guideStore, outcome };
}

async function refusal<Refusal>(change: Promise<unknown>): Promise<Refusal> {
  return change.then(
    () => {
      throw new Error('not refused');
    },
    (reason: unknown) => reason as Refusal,
  );
}

describe('changeGuide', () => {
  it.each<[string, Partial<GuideDetails> | undefined]>([
    ['the deactivation', undefined],
    ['a language taken away', { languages: ['en'] }],
    ['a start taken away', { availability: [{ weekday: 2, start: '11:30' }] }],
    ['a new absence', { absences: [{ from: '2027-01-19', to: '2027-01-19' }] }],
  ])('moves the confirmed visits after %s, changing only their guide', async (_case, change) => {
    const { deactivate, save, reassignments, outcome } = setup({ visits: [booked(41)] });
    const apply = (confirmed: SeenReassignment[]) => (change ? save(change, confirmed) : deactivate(confirmed));

    const moved = await apply([seen(41)]);

    expect(reassignments.setGuide.mock.calls).toEqual([[41, 7]]);
    expect(moved).toEqual([{ bookingId: 41, from: 3, to: 7 }]);
    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it('asks for the confirmation, with the moves, and moves nothing without it', async () => {
    const { deactivate, reassignments, outcome } = setup({ visits: [booked(41)] });

    const error = await refusal<ReassignmentsNotConfirmed>(deactivate());

    expect(error).toBeInstanceOf(ReassignmentsNotConfirmed);
    expect(error.details.reassignments).toEqual([
      {
        bookingId: 41,
        day: '2027-01-19',
        start: '10:00',
        contactName: 'Anna Verdi',
        guide: { id: 7, firstName: 'Luca', lastName: 'Toscano' },
      },
    ]);
    expect(reassignments.setGuide).not.toHaveBeenCalled();
    expect(outcome).not.toHaveBeenCalled();
  });

  it.each([
    ['only one of two moves was seen', [seen(41)]],
    ['a visit was seen at its old time', [seen(41), seen(42, '2027-01-19', '10:00')]],
  ])('asks again when %s', async (_case, confirmed) => {
    const { deactivate, reassignments } = setup({ visits: [booked(41), booked(42, '2027-01-19', '11:30')] });

    await expect(deactivate(confirmed)).rejects.toThrow(ReassignmentsNotConfirmed);

    expect(reassignments.setGuide).not.toHaveBeenCalled();
  });

  it('accepts a confirmation with a move that is not needed any more', async () => {
    const { deactivate, reassignments } = setup({ visits: [booked(41)] });

    await deactivate([seen(41), seen(42, '2027-01-26')]);

    expect(reassignments.setGuide.mock.calls).toEqual([[41, 7]]);
  });

  it('refuses the change when one slot has no other guide, before asking for the confirmation', async () => {
    const { deactivate, reassignments, outcome } = setup({
      visits: [booked(41), booked(42, '2027-01-19', '11:30')],
      others: [{ day: '2027-01-19', start: '11:30', guideId: 7, people: 2 }],
    });

    const error = await refusal<NoOtherGuide>(deactivate([seen(41)]));

    expect(error).toBeInstanceOf(NoOtherGuide);
    expect(error.details.slots).toEqual([{ day: '2027-01-19', start: '11:30' }]);
    expect(reassignments.setGuide).not.toHaveBeenCalled();
    expect(outcome).not.toHaveBeenCalled();
  });

  it('moves nothing when the change does not stop the guide from leading the visits', async () => {
    const { save, reassignments, outcome } = setup({ visits: [booked(41)] });

    await expect(save({ phone: '095 123456' })).resolves.toEqual([]);

    expect(reassignments.setGuide).not.toHaveBeenCalled();
    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it.each([
    ['of a day gone by', booked(41, '2027-01-05')],
    ['already begun', booked(41, '2027-01-12')],
  ])('leaves a visit %s with its guide', async (_case, visit) => {
    const { deactivate, reassignments, bookings, outcome } = setup({ visits: [visit], guides: [maria] });

    await expect(deactivate()).resolves.toEqual([]);

    expect(reassignments.findByGuide).toHaveBeenCalledWith(3, '2027-01-12');
    expect(reassignments.setGuide).not.toHaveBeenCalled();
    // No visit to move: the other bookings are not read while they wait.
    expect(bookings.findConfirmed).not.toHaveBeenCalled();
    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it('moves a visit later today', async () => {
    const { deactivate, reassignments, bookings } = setup({ visits: [booked(41, '2027-01-12', '11:30')] });

    await deactivate([seen(41, '2027-01-12', '11:30')]);

    expect(reassignments.setGuide.mock.calls).toEqual([[41, 7]]);
    expect(bookings.findConfirmed).toHaveBeenCalledWith('2027-01-12', '9999-12-31');
  });

  it('refuses a guide that does not exist', async () => {
    const { deactivate, outcome } = setup({ visits: [booked(41)] });

    await expect(deactivate([], 99)).rejects.toThrow(GuideNotFound);

    expect(outcome).not.toHaveBeenCalled();
  });
});
