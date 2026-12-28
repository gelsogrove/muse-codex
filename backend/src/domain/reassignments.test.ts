import { type GuidedVisit, NoOtherGuide, ReassignmentsNotConfirmed, checkConfirmed, reassignmentsFor } from './bookings';
import type { Guide, Slot } from './guides';

/** 12 January 2027 is a Tuesday. */
const guide = (id: number, change: Partial<Guide> = {}): Guide => ({
  id,
  firstName: `Nome${id}`,
  lastName: `Cognome${id}`,
  phone: '333 1234567',
  email: 'guida@example.com',
  languages: ['it', 'en'],
  availability: [
    { weekday: 2, start: '10:00' },
    { weekday: 2, start: '11:30' },
  ],
  absences: [],
  active: true,
  ...change,
});

const visit = (bookingId: number, day = '2027-01-12', start = '10:00'): GuidedVisit => ({
  bookingId,
  day,
  start,
  language: 'it',
  contactName: 'Anna Verdi',
});

const taken = ({ day, start }: Slot, guideId: number | null) => ({ day, start, guideId });

/** Guide 3 is the one who changes, from `before` to `after`. */
const before = guide(3);
const stopped = guide(3, { active: false });

const move = (bookingId: number, guideId: number, day = '2027-01-12', start = '10:00') => ({
  bookingId,
  day,
  start,
  contactName: 'Anna Verdi',
  guide: { id: guideId, firstName: `Nome${guideId}`, lastName: `Cognome${guideId}` },
});

function slotsRefused(action: () => unknown): Slot[] {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(NoOtherGuide);
    return (error as NoOtherGuide).details.slots;
  }
  throw new Error('not refused');
}

describe('reassignmentsFor', () => {
  it.each([
    ['is deactivated', stopped],
    ['loses the language of the visit', guide(3, { languages: ['en'] })],
    ['loses the start of the visit', guide(3, { availability: [{ weekday: 2, start: '11:30' }] })],
    ['is absent that day', guide(3, { absences: [{ from: '2027-01-12', to: '2027-01-12' }] })],
  ])('moves the visit of a guide who %s', (_case, after) => {
    expect(reassignmentsFor([visit(41)], before, [after, guide(7)], [])).toEqual([move(41, 7)]);
  });

  it('moves nothing when the guide can still lead the visits', () => {
    const after = guide(3, { phone: '', languages: ['it'] });

    expect(reassignmentsFor([visit(41)], before, [after, guide(7)], [])).toEqual([]);
  });

  it('moves nothing that the guide could not lead before the change either', () => {
    const could = guide(3, { languages: ['en'] });

    expect(reassignmentsFor([visit(41)], could, [stopped], [])).toEqual([]);
  });

  it('chooses the free guide with the lowest number', () => {
    const guides = [guide(9), stopped, guide(7)];

    expect(reassignmentsFor([visit(41)], before, guides, [])).toEqual([move(41, 7)]);
  });

  it.each([
    ['is not active', guide(5, { active: false })],
    ['does not speak the language', guide(5, { languages: ['en'] })],
    ['is not available then', guide(5, { availability: [] })],
    ['is absent that day', guide(5, { absences: [{ from: '2027-01-01', to: '2027-01-31' }] })],
  ])('passes over a guide who %s', (_case, unfit) => {
    expect(reassignmentsFor([visit(41)], before, [stopped, unfit, guide(7)], [])).toEqual([move(41, 7)]);
  });

  it('passes over a guide who has a group in that slot, not in another one', () => {
    const booked = [taken(visit(1), 5), taken(visit(2, '2027-01-12', '11:30'), 7)];

    expect(reassignmentsFor([visit(41)], before, [stopped, guide(5), guide(7)], booked)).toEqual([move(41, 7)]);
  });

  it('does not count the limit of simultaneous visits: their number stays the same', () => {
    const booked = [taken(visit(41), 3), taken(visit(1), 1), taken(visit(2), 2), taken(visit(3), null)];
    const guides = [guide(1), guide(2), stopped, guide(7)];

    expect(reassignmentsFor([visit(41)], before, guides, booked)).toEqual([move(41, 7)]);
  });

  it('refuses every move when one slot has no other guide, and lists only those slots in order', () => {
    const visits = [visit(43, '2027-01-19'), visit(41), visit(42, '2027-01-12', '11:30')];
    const booked = [taken(visit(1, '2027-01-19'), 7), taken(visit(2, '2027-01-12', '11:30'), 7)];

    const refused = slotsRefused(() => reassignmentsFor(visits, before, [stopped, guide(7)], booked));

    expect(refused).toEqual([
      { day: '2027-01-12', start: '11:30' },
      { day: '2027-01-19', start: '10:00' },
    ]);
  });

  it('gives the moves in order of day and time', () => {
    const visits = [visit(43, '2027-01-19'), visit(42, '2027-01-12', '11:30'), visit(41)];

    const moves = reassignmentsFor(visits, before, [stopped, guide(7)], []);

    expect(moves.map(({ bookingId }) => bookingId)).toEqual([41, 42, 43]);
  });
});

describe('checkConfirmed', () => {
  const seen = { bookingId: 41, day: '2027-01-12', start: '10:00', guideId: 7 };

  it.each([
    ['nothing was seen', []],
    ['another guide was seen', [{ ...seen, guideId: 9 }]],
    ['the visit was moved to another day', [{ ...seen, day: '2027-01-19' }]],
    ['the visit was moved to another time', [{ ...seen, start: '11:30' }]],
    ['another booking was seen', [{ ...seen, bookingId: 42 }]],
  ])('refuses and gives the moves to make when %s', (_case, confirmed) => {
    expect.assertions(2);
    try {
      checkConfirmed([move(41, 7)], confirmed);
    } catch (error) {
      expect(error).toBeInstanceOf(ReassignmentsNotConfirmed);
      expect((error as ReassignmentsNotConfirmed).details.reassignments).toEqual([move(41, 7)]);
    }
  });

  it('refuses when only one of the moves was seen', () => {
    expect(() => checkConfirmed([move(41, 7), move(42, 7, '2027-01-19')], [seen])).toThrow(
      ReassignmentsNotConfirmed,
    );
  });

  it.each([
    ['all the moves were seen', [move(41, 7)], [seen]],
    ['a move seen is not needed any more', [move(41, 7)], [{ ...seen, bookingId: 12 }, seen]],
    ['there is nothing to move', [], [seen]],
  ])('accepts when %s', (_case, moves, confirmed) => {
    expect(() => checkConfirmed(moves, confirmed)).not.toThrow();
  });
});
