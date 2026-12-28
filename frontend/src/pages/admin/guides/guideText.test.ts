import type { Guide } from '../../../api/guides';
import { winter } from '../calendar/testData';
import {
  availabilityStarts,
  noOtherGuideText,
  reassignmentText,
  sameDetails,
  seenReassignments,
  toDetails,
  toForm,
  withStart,
} from './guideText';

const guide: Guide = {
  id: 1,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['de', 'it'],
  availability: [
    { weekday: 2, start: '10:00' },
    { weekday: 0, start: '16:00' },
  ],
  absences: [
    { from: '2027-08-01', to: '2027-08-14' },
    { from: '2027-01-12', to: '2027-01-12' },
  ],
};

describe('availabilityStarts', () => {
  it('lists the starts of every period once, in order', () => {
    const periods = [
      { ...winter, slotStarts: ['15:00', '10:00'] },
      { ...winter, slotStarts: ['17:30', '10:00', '16:00'] },
    ];

    expect(availabilityStarts(periods)).toEqual(['10:00', '15:00', '16:00', '17:30']);
  });

  it('skips a start left empty', () => {
    expect(availabilityStarts([{ ...winter, slotStarts: ['', '10:00'] }])).toEqual(['10:00']);
  });
});

describe('withStart', () => {
  const availability = [{ weekday: 2, start: '14:45' }];

  it('adds a start and keeps the others, even those no calendar shows', () => {
    expect(withStart(availability, 1, '10:00', true)).toEqual([
      { weekday: 2, start: '14:45' },
      { weekday: 1, start: '10:00' },
    ]);
  });

  it('removes only the start of that day', () => {
    const two = [...availability, { weekday: 3, start: '14:45' }];

    expect(withStart(two, 3, '14:45', false)).toEqual(availability);
  });
});

describe('toForm and toDetails', () => {
  it('starts empty for a new guide', () => {
    expect(toDetails(toForm(null))).toEqual({
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      languages: [],
      availability: [],
      absences: [],
    });
  });

  it('opens the absences in order of date', () => {
    expect(toForm(guide).absences.map(({ from }) => from)).toEqual(['2027-01-12', '2027-08-01']);
  });

  it('sends only the details, with the names trimmed and the lists in order', () => {
    const form = { ...toForm(guide), firstName: ' Maria ', lastName: 'Rossi  ' };

    expect(toDetails(form)).toEqual({
      firstName: 'Maria',
      lastName: 'Rossi',
      phone: '',
      email: '',
      languages: ['it', 'de'],
      availability: [
        { weekday: 0, start: '16:00' },
        { weekday: 2, start: '10:00' },
      ],
      absences: [
        { from: '2027-01-12', to: '2027-01-12' },
        { from: '2027-08-01', to: '2027-08-14' },
      ],
    });
  });
});

describe('sameDetails', () => {
  it('is true when a box is cleared and ticked again', () => {
    const form = toForm(guide);
    const cleared = withStart(form.availability, 2, '10:00', false);
    const ticked = { ...form, availability: withStart(cleared, 2, '10:00', true) };

    expect(sameDetails(form, ticked)).toBe(true);
  });

  it('is false when a value changes', () => {
    expect(sameDetails(toForm(guide), { ...toForm(guide), phone: '333 1234567' })).toBe(false);
  });
});

describe('visits that move to another guide', () => {
  const reassignment = {
    bookingId: 41,
    day: '2027-01-12',
    start: '10:00',
    contactName: 'Anna Verdi',
    guide: { id: 7, firstName: 'Luca', lastName: 'Toscano' },
  };

  it('says when the visit is, whose it is and who leads it', () => {
    expect(reassignmentText(reassignment)).toBe('martedì 12 gennaio 2027, 10:00 · Anna Verdi: passa a Luca Toscano');
  });

  it('keeps of each move what the server compares', () => {
    expect(seenReassignments([reassignment])).toEqual([
      { bookingId: 41, day: '2027-01-12', start: '10:00', guideId: 7 },
    ]);
  });

  it('lists the times that have no other guide after what did not happen', () => {
    const slots = [
      { day: '2027-01-12', start: '10:00' },
      { day: '2027-01-14', start: '11:30' },
    ];

    expect(noOtherGuideText('Non è stato salvato niente.', slots)).toBe(
      'Non è stato salvato niente. In questi orari non c’è un’altra guida libera che parla la lingua della visita: ' +
        'martedì 12 gennaio 2027 alle 10:00, giovedì 14 gennaio 2027 alle 11:30. Prima modifica o cancella queste ' +
        'prenotazioni in «Prenotazioni», oppure rendi disponibile un’altra guida.',
    );
  });
});
