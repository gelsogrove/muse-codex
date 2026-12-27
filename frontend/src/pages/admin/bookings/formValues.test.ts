import {
  currentOf,
  emptyForm,
  formErrors,
  guideKey,
  hasChanges,
  isWritten,
  keepOffered,
  lostChoice,
  offeredSlots,
  startingDay,
  toRequest,
  type FormValues,
} from './formValues';
import { annaDetail, options } from './testData';

const filled: FormValues = {
  day: '2027-01-12',
  start: '10:00',
  guide: '7:it',
  participants: { school: 25, full: 2, youth: 0 },
  contact: { name: 'Scuola Esempio', email: '', phone: '+39 000 0000000' },
};

describe('startingDay', () => {
  it.each([
    ['2027-01-12', '2027-01-12'],
    ['2027-01-10', '2027-01-10'],
    ['2027-01-09', '2027-01-10'],
  ])('proposes for the list of %s the day %s', (listDay, day) => {
    expect(startingDay(listDay, '2027-01-10')).toBe(day);
  });
});

describe('guideKey', () => {
  it('tells apart the languages of one guide', () => {
    expect(options.slots[0].guides.map(guideKey)).toEqual(['7:it', '7:de']);
  });
});

describe('keepOffered', () => {
  it('keeps the time and the guide still offered', () => {
    expect(keepOffered(filled, options.slots)).toEqual(filled);
  });

  it('clears the guide no longer free, and keeps the rest', () => {
    expect(keepOffered({ ...filled, start: '11:30' }, options.slots)).toEqual({ ...filled, start: '11:30', guide: '' });
  });

  it('clears a time no longer offered and its guide, not the people and the contact', () => {
    expect(keepOffered(filled, [])).toEqual({ ...filled, start: '', guide: '' });
  });
});

describe('lostChoice', () => {
  it.each([
    [{ start: '', guide: '' }, 'start'],
    [{ start: '10:00', guide: '' }, 'guide'],
    [{ start: '10:00', guide: '7:it' }, null],
  ])('after %j names %s', (after, lost) => {
    expect(lostChoice(filled, { ...filled, ...after })).toBe(lost);
  });

  it('names nothing when nothing was chosen', () => {
    expect(lostChoice(emptyForm('2027-01-12'), emptyForm('2027-01-13'))).toBeNull();
  });
});

describe('isWritten', () => {
  it('is false for the form just opened, whatever its day', () => {
    expect(isWritten(emptyForm('2027-01-12'))).toBe(false);
    expect(isWritten({ ...emptyForm('2027-03-01'), participants: { full: 0 } })).toBe(false);
  });

  it.each([
    { start: '10:00' },
    { participants: { full: 1 } },
    { contact: { name: '', email: '', phone: '3' } },
  ])('is true with %j', (change) => {
    expect(isWritten({ ...emptyForm('2027-01-12'), ...change })).toBe(true);
  });
});

describe('formErrors', () => {
  it('accepts a form without email', () => {
    expect(formErrors(filled)).toEqual([]);
  });

  it('names what is missing, in the order of the form', () => {
    expect(formErrors(emptyForm('2027-01-12'))).toEqual(['start', 'name', 'phone', 'people']);
  });

  it('refuses an email written badly', () => {
    expect(formErrors({ ...filled, contact: { ...filled.contact, email: 'scuola' } })).toEqual(['email']);
  });
});

describe('toRequest', () => {
  it('sends the guide with its language, only the tariffs with people and the total seen', () => {
    expect(toRequest(filled, options.tariffs)).toEqual({
      day: '2027-01-12',
      start: '10:00',
      guideId: 7,
      language: 'it',
      participants: { school: 25, full: 2 },
      contact: filled.contact,
      total: 25 * 800 + 2 * 1200,
    });
  });

  it('sends no guide and no guide fee without one', () => {
    const request = toRequest({ ...filled, guide: '' }, options.tariffs);

    expect(request).not.toHaveProperty('guideId');
    expect(request).not.toHaveProperty('language');
    expect(request.total).toBe(25 * 300 + 2 * 700);
  });
});

describe('keepOffered with a full time', () => {
  it('clears it, with its guide, and keeps the rest', () => {
    const written = { ...emptyForm('2027-01-12'), start: '10:00', guide: '7:it', participants: { school: 25 } };

    const kept = keepOffered(written, [{ ...options.slots[0], seatsLeft: 0 }]);

    expect(kept).toEqual({ ...written, start: '', guide: '' });
  });
});

describe('currentOf', () => {
  it('starts the form from the booking, with its guide in the language of the visit', () => {
    expect(currentOf(annaDetail)).toEqual({
      values: {
        day: '2027-01-12',
        start: '10:00',
        guide: '7:it',
        participants: { full: 3, reduced: 1 },
        contact: annaDetail.contact,
      },
      guide: { id: 7, firstName: 'Maria', lastName: 'Rossi', language: 'it' },
    });
  });

  it('has no guide for a booking without one', () => {
    const current = currentOf({ ...annaDetail, guide: null, language: null });

    expect(current.guide).toBeNull();
    expect(current.values.guide).toBe('');
  });
});

describe('offeredSlots', () => {
  const current = currentOf(annaDetail);
  const german = options.slots[0].guides[1];

  it('is what the day offers for a new booking', () => {
    expect(offeredSlots(options.slots, current.values, undefined)).toEqual(options.slots);
  });

  it('adds the time and the guide of the booking when they are no longer offered', () => {
    expect(offeredSlots([options.slots[1]], current.values, current)).toEqual([
      { start: '10:00', guides: [current.guide], own: true },
      options.slots[1],
    ]);
  });

  it('keeps the seats of its time, and does not list its guide twice', () => {
    expect(offeredSlots(options.slots, current.values, current)).toEqual([
      { ...options.slots[0], own: true },
      options.slots[1],
    ]);
  });

  it('adds nothing on another day', () => {
    expect(offeredSlots([], { ...current.values, day: '2027-01-13' }, current)).toEqual([]);
  });

  it.each([
    ['other people', { participants: { full: 4, reduced: 1 } }],
    ['another time', { start: '11:30' }],
  ])('does not add the guide with %s', (_case, change) => {
    const slots = [{ start: '10:00', guides: [german], seatsLeft: 46 }];

    const [first] = offeredSlots(slots, { ...current.values, ...change }, current);

    expect(first.guides).toEqual([german]);
  });
});

describe('keepOffered with the time of the booking changed', () => {
  it('keeps it even when full', () => {
    const current = currentOf(annaDetail);
    const slots = offeredSlots([{ ...options.slots[0], seatsLeft: 0 }], current.values, current);

    expect(keepOffered(current.values, slots)).toEqual(current.values);
  });
});

describe('hasChanges', () => {
  const { values } = currentOf(annaDetail);

  it('is false for the same values, also with a tariff written as nobody', () => {
    expect(hasChanges(values, { ...values, participants: { ...values.participants, school: 0 } })).toBe(false);
  });

  it.each([
    { day: '2027-01-13' },
    { start: '11:30' },
    { guide: '' },
    { participants: { full: 3 } },
    { contact: { ...annaDetail.contact, phone: '+39 111' } },
  ])('is true with %j', (change) => {
    expect(hasChanges(values, { ...values, ...change })).toBe(true);
  });
});
