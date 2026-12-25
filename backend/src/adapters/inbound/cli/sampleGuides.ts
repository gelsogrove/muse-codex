import type { AvailableStart, Guide } from '../../../domain/guides';

type SampleGuide = Omit<Guide, 'id'>;

const TUESDAY_TO_FRIDAY = [2, 3, 4, 5];
const WEEKEND = [6, 0];

function availableAt(weekdays: number[], starts: string[]): AvailableStart[] {
  return weekdays.flatMap((weekday) => starts.map((start) => ({ weekday, start })));
}

/** Invented people: names from the designs, contacts that cannot reach anyone. */
export const SAMPLE_GUIDES: SampleGuide[] = [
  {
    firstName: 'Maria',
    lastName: 'Rossi',
    phone: '+39 000 0000001',
    email: 'maria.rossi@example.com',
    languages: ['it', 'en'],
    active: true,
    availability: availableAt([...TUESDAY_TO_FRIDAY, ...WEEKEND], ['10:00', '11:30']),
    absences: [],
  },
  {
    firstName: 'Luca',
    lastName: 'Toscano',
    phone: '+39 000 0000002',
    email: 'luca.toscano@example.com',
    languages: ['it', 'fr'],
    active: true,
    availability: availableAt(TUESDAY_TO_FRIDAY, ['10:00', '15:00', '16:00']),
    absences: [{ from: '2027-08-01', to: '2027-08-14' }],
  },
  {
    firstName: 'Elena',
    lastName: 'Ferri',
    phone: '+39 000 0000003',
    email: 'elena.ferri@example.com',
    languages: ['it', 'es'],
    active: true,
    availability: availableAt(WEEKEND, ['10:00', '11:30', '15:00', '16:00', '17:30']),
    absences: [],
  },
  {
    firstName: 'Paolo',
    lastName: 'Greco',
    phone: '',
    email: '',
    languages: ['en', 'de'],
    active: true,
    // Monday too: the museum opens on the Mondays of August.
    availability: availableAt([1, ...TUESDAY_TO_FRIDAY], ['15:00', '16:00', '17:30']),
    absences: [],
  },
  {
    firstName: 'Anna',
    lastName: 'Pugliese',
    phone: '+39 000 0000005',
    email: 'anna.pugliese@example.com',
    languages: ['it'],
    active: false,
    availability: availableAt(TUESDAY_TO_FRIDAY, ['10:00']),
    absences: [],
  },
];

/** The sample guides whose name is not there yet. */
export function missingFrom(guides: Pick<Guide, 'firstName' | 'lastName'>[]): SampleGuide[] {
  return SAMPLE_GUIDES.filter(
    (sample) =>
      !guides.some(({ firstName, lastName }) => firstName === sample.firstName && lastName === sample.lastName),
  );
}
