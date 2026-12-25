import type { Guide } from '../../../api/guides';

export const maria: Guide = {
  id: 1,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '333 1234567',
  email: 'maria@example.com',
  languages: ['de', 'it'],
  availability: [
    { weekday: 2, start: '10:00' },
    // A start that no period has: the table does not show it.
    { weekday: 3, start: '14:45' },
  ],
  absences: [
    { from: '2027-08-01', to: '2027-08-14' },
    { from: '2027-01-12', to: '2027-01-12' },
  ],
};

export const anna: Guide = {
  id: 2,
  active: false,
  firstName: 'Anna',
  lastName: 'Pugliese',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [],
  absences: [],
};
