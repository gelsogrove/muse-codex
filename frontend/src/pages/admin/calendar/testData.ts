import type { Period } from '../../../api/calendar';

export const winter: Period = {
  name: 'Inverno',
  startsOn: '09-08',
  endsOn: '06-30',
  holidaysOnly: false,
  morning: { from: '09:30', to: '12:30' },
  afternoon: { from: '15:00', to: '18:00' },
  slotStarts: ['10:00', '11:30', '15:00'],
  closedWeekday: 1,
  closedWeekdayExceptMonth: null,
};
