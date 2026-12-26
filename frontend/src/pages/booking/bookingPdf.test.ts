import type { Language } from '../../i18n/translate';
import { bookingPdf } from './bookingPdf';
import { readPdf } from './pdfTestReader';
import { readQr } from './qrTestReader';

const booking = {
  day: '2027-01-13',
  start: '10:00',
  language: 'it' as const,
  guideName: 'Maria',
  participants: 4,
  code: '7K3M-9QXT-2BFW',
};

const museum = ['Museo del Codex', 'Corigliano-Rossano'];

/** The second number is on a row of its own, with no name. */
const contacts = (phone: string, email: string) => [
  ...[phone, '+39 0983 525263', '+39 340 4759406'],
  ...[email, 'info@museocodexrossano.it'],
];

const expected: [Language, string[]][] = [
  [
    'it',
    [
      ...museum,
      'Prenotazione confermata',
      booking.code,
      ...['Giorno', 'Mercoledì 13 gennaio 2027', 'Ora', '10:00', 'Guida', 'Maria (Italiano)', 'Persone', '4'],
      'Mostri il QR code all’ingresso.',
      'Per modificare o annullare contatti il museo',
      ...contacts('Telefono', 'Email'),
    ],
  ],
  [
    'en',
    [
      ...museum,
      'Booking confirmed',
      booking.code,
      ...['Day', 'Wednesday, 13 January 2027', 'Time', '10:00', 'Guide', 'Maria (Italian)', 'People', '4'],
      'Show the QR code at the entrance.',
      'To change or cancel, contact the museum',
      ...contacts('Phone', 'Email'),
    ],
  ],
  [
    'es',
    [
      ...museum,
      'Reserva confirmada',
      booking.code,
      ...['Día', 'Miércoles, 13 de enero de 2027', 'Hora', '10:00', 'Guía', 'Maria (Italiano)', 'Personas', '4'],
      'Muestre el código QR en la entrada.',
      'Para modificar o anular, póngase en contacto con el museo',
      ...contacts('Teléfono', 'Correo electrónico'),
    ],
  ],
  [
    'fr',
    [
      ...museum,
      'Réservation confirmée',
      booking.code,
      ...['Jour', 'Mercredi 13 janvier 2027', 'Heure', '10:00', 'Guide', 'Maria (Italien)', 'Personnes', '4'],
      'Présentez le QR code à l’entrée.',
      'Pour modifier ou annuler, contactez le musée',
      ...contacts('Téléphone', 'E-mail'),
    ],
  ],
  [
    'de',
    [
      ...museum,
      'Buchung bestätigt',
      booking.code,
      ...['Tag', 'Mittwoch, 13. Januar 2027', 'Uhrzeit', '10:00', 'Guide', 'Maria (Italienisch)', 'Personen', '4'],
      'Zeigen Sie den QR-Code am Eingang.',
      'Zum Ändern oder Stornieren kontaktieren Sie das Museum',
      ...contacts('Telefon', 'E-Mail'),
    ],
  ],
];

describe('bookingPdf', () => {
  // Nothing more: no total, rates or data of who books.
  it.each(expected)('writes in %s only what is needed at the entrance', (language, texts) => {
    expect(readPdf(bookingPdf(language, booking).content).texts).toEqual(texts);
  });

  it('says that there is no guide', () => {
    const { content } = bookingPdf('it', { ...booking, language: null, guideName: null });

    expect(readPdf(content).texts).toContain('Senza guida');
  });

  it('draws a QR code that a reader reads back as the code', () => {
    const { rects } = readPdf(bookingPdf('it', booking).content);

    // PDF measures from the bottom: turned over again, or the image would be mirrored.
    expect(readQr(rects.map(([x, y, width, height]) => [x, 842 - y - height, width, height]), 842)).toBe(booking.code);
  });

  it('is named after the day, without the code', () => {
    expect(bookingPdf('de', booking).fileName).toBe('museo-codex-2027-01-13.pdf');
  });
});
