import type { BookingDetail, BookingOptions, BookingRow } from '../../../api/adminBookings';

export const annaRow: BookingRow = {
  id: 41,
  start: '10:00',
  contactName: 'Anna Prova',
  participants: 4,
  guide: { firstName: 'Maria', lastName: 'Rossi' },
  language: 'it',
  total: 4600,
};

export const paoloRow: BookingRow = {
  id: 42,
  start: '11:30',
  contactName: 'Paolo Esempio',
  participants: 2,
  guide: null,
  language: null,
  total: 1400,
};

export const cancelledRow: BookingRow = { ...paoloRow, id: 43, cancelled: true };

export const annaDetail: BookingDetail = {
  id: 41,
  day: '2027-01-12',
  start: '10:00',
  participants: 4,
  contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
  guide: { id: 7, firstName: 'Maria', lastName: 'Rossi' },
  language: 'it',
  code: '7K3M-9QXT-2BFW',
  payment: {
    status: 'paid',
    paidOn: '2026-12-26',
    tickets: [
      { tariff: 'full', people: 3, price: 700, amount: 2100 },
      { tariff: 'reduced', people: 1, price: 500, amount: 500 },
    ],
    guideFee: { people: 4, price: 500, amount: 2000 },
    total: 4600,
  },
};

export const options: BookingOptions = {
  slots: [
    {
      start: '10:00',
      seatsLeft: 46,
      guides: [
        { id: 7, firstName: 'Maria', lastName: 'Rossi', language: 'it' },
        { id: 7, firstName: 'Maria', lastName: 'Rossi', language: 'de' },
      ],
    },
    { start: '11:30', guides: [], seatsLeft: 50 },
  ],
  tariffs: [
    { tariff: 'full', ticketPrice: 700, guideFee: 500 },
    { tariff: 'reduced', ticketPrice: 500, guideFee: 500 },
    { tariff: 'youth', ticketPrice: 400, guideFee: 500 },
    { tariff: 'school', ticketPrice: 300, guideFee: 500 },
    { tariff: 'childUnder7', ticketPrice: 0, guideFee: 0 },
    { tariff: 'disability', ticketPrice: 0, guideFee: 500 },
  ],
  groupLimits: { min: 2, max: 16 },
};
