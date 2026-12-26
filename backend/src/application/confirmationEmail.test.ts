import { bookingPdf } from '../shared/bookingPdf';
import type { Language } from '../shared/translate';
import { confirmationEmail } from './confirmationEmail';

const booking = {
  day: '2027-01-13',
  start: '10:00',
  language: 'it' as const,
  participants: 4,
  total: 4600,
  guideName: 'Maria',
  code: '7K3M-9QXT-2BFW',
};

const email = (language: Language, change = {}) =>
  confirmationEmail(language, { ...booking, ...change }, 'anna@example.com');

describe('confirmationEmail', () => {
  it('writes the whole text in Italian, to the address of the contact only', () => {
    expect(email('it')).toMatchObject({
      to: 'anna@example.com',
      subject: 'Prenotazione confermata · Museo del Codex',
      text: [
        'Museo del Codex, Corigliano-Rossano',
        'Prenotazione confermata',
        '',
        'Giorno: Mercoledì 13 gennaio 2027',
        'Ora: 10:00',
        'Guida: Maria (Italiano)',
        'Persone: 4',
        'Codice: 7K3M-9QXT-2BFW',
        '',
        'Il QR code è nel PDF allegato: lo mostri all’ingresso.',
        '',
        'Per modificare o annullare contatti il museo',
        'Telefono: +39 0983 525263, +39 340 4759406',
        'Email: info@museocodexrossano.it',
        '',
        'Se non ha prenotato Lei, ignori questa email.',
      ].join('\n'),
    });
  });

  it.each<[Language, string, string]>([
    ['en', 'Booking confirmed', 'Code: 7K3M-9QXT-2BFW'],
    ['es', 'Reserva confirmada', 'Código: 7K3M-9QXT-2BFW'],
    ['fr', 'Réservation confirmée', 'Code\u202f: 7K3M-9QXT-2BFW'],
    ['de', 'Buchung bestätigt', 'Code: 7K3M-9QXT-2BFW'],
  ])('writes in %s the subject and the text', (language, title, code) => {
    const { subject, text } = email(language);

    expect(subject).toBe(`${title} · Museo del Codex`);
    expect(text.split('\n')).toEqual(expect.arrayContaining([title, code]));
  });

  it.each<Language>(['it', 'en', 'es', 'fr', 'de'])('attaches in %s the PDF that the page downloads', (language) => {
    const { fileName, content } = bookingPdf(language, booking);

    expect(email(language).attachment).toEqual({ fileName, content });
  });

  it('says that there is no guide', () => {
    expect(email('it', { language: null, guideName: null }).text).toContain('Guida: Senza guida\n');
  });

  it.each<Language>(['it', 'en', 'es', 'fr', 'de'])('writes in %s no total and no price', (language) => {
    expect(`${email(language).subject}\n${email(language).text}`).not.toMatch(/€|\b46\b|4600/);
  });
});
