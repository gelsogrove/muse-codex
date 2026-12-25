import { canLead, type Guide } from './guides';

// 12 January 2027 is a Tuesday.
const slot = { day: '2027-01-12', start: '10:00' };

const guide: Guide = {
  id: 1,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['it', 'en'],
  availability: [{ weekday: 2, start: '10:00' }],
  absences: [],
};

describe('canLead', () => {
  it('accepts an active guide who speaks the language and is available then', () => {
    expect(canLead(guide, slot, 'en')).toBe(true);
  });

  it.each<[string, Partial<Guide>]>([
    ['is deactivated', { active: false }],
    ['does not speak the language', { languages: ['it'] }],
    ['is available another day of the week', { availability: [{ weekday: 3, start: '10:00' }] }],
    ['is available at another time', { availability: [{ weekday: 2, start: '11:30' }] }],
    ['is absent that day', { absences: [{ from: '2027-01-12', to: '2027-01-12' }] }],
    ['is absent from that day', { absences: [{ from: '2027-01-12', to: '2027-01-20' }] }],
    ['is absent up to that day', { absences: [{ from: '2027-01-01', to: '2027-01-12' }] }],
  ])('refuses a guide who %s', (_case, change) => {
    expect(canLead({ ...guide, ...change }, slot, 'en')).toBe(false);
  });

  it('ignores the absences of other days', () => {
    const absences = [
      { from: '2027-01-01', to: '2027-01-11' },
      { from: '2027-01-13', to: '2027-01-20' },
    ];

    expect(canLead({ ...guide, absences }, slot, 'en')).toBe(true);
  });
});
