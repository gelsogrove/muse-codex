import type { AnyTariff } from '../../api/adminBookings';

export const TARIFF_NAMES: Record<AnyTariff, string> = {
  full: 'Intero',
  reduced: 'Ridotto',
  youth: 'Ridotto ragazzi 7 - 17',
  school: 'Scuole',
  childUnder7: 'Bambini sotto i 7 anni',
  disability: 'Persone con disabilità oltre il 74%, con accompagnatore',
};
