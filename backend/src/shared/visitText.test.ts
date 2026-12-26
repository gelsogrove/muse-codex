import { clockTime, dayName, fullDay, languageInSentence, languageName, money, monthTitle, weekdayInitials } from './visitText';

describe('visit texts', () => {
  it.each([
    ['it', 'Gennaio 2027'],
    ['en', 'January 2027'],
    ['es', 'Enero de 2027'],
    ['fr', 'Janvier 2027'],
    ['de', 'Januar 2027'],
  ] as const)('writes the month in %s', (language, title) => {
    expect(monthTitle(language, '2027-01')).toBe(title);
  });

  it.each([
    ['it', ['L', 'M', 'M', 'G', 'V', 'S', 'D']],
    ['en', ['M', 'T', 'W', 'T', 'F', 'S', 'S']],
    ['es', ['L', 'M', 'X', 'J', 'V', 'S', 'D']],
    ['fr', ['L', 'M', 'M', 'J', 'V', 'S', 'D']],
    ['de', ['M', 'D', 'M', 'D', 'F', 'S', 'S']],
  ] as const)('writes the initials of the week in %s, Monday first', (language, initials) => {
    expect(weekdayInitials(language)).toEqual(initials);
  });

  it('writes a day in full', () => {
    expect(fullDay('it', '2027-01-12')).toBe('martedì 12 gennaio 2027');
  });

  it('writes the chosen day with a capital letter', () => {
    expect(dayName('it', '2027-01-12')).toBe('Martedì 12 gennaio');
    expect(dayName('de', '2027-01-12')).toBe('Dienstag, 12. Januar');
  });

  it('writes a time of the museum without moving it', () => {
    expect(clockTime('de', '17:30')).toBe('17:30');
    expect(clockTime('en', '10:00')).toBe('10:00');
  });

  it.each([
    ['it', 700, '7\u00a0€'],
    ['it', 750, '7,50\u00a0€'],
    ['en', 4600, '€46'],
    ['de', 0, '0\u00a0€'],
  ] as const)('writes, in %s, %i cents', (language, cents, price) => {
    expect(money(language, cents)).toBe(price);
  });

  it.each([
    ['it', 'it', 'italiano'],
    ['es', 'fr', 'francés'],
    ['fr', 'es', 'espagnol'],
    ['en', 'it', 'Italian'],
    ['de', 'en', 'Englisch'],
  ] as const)('writes, in %s, the language %s as inside a sentence', (language, visit, name) => {
    expect(languageInSentence(language, visit)).toBe(name);
  });

  it.each([
    ['it', 'de', 'Tedesco'],
    ['en', 'it', 'Italian'],
    ['es', 'fr', 'Francés'],
    ['fr', 'es', 'Espagnol'],
    ['de', 'en', 'Englisch'],
  ] as const)('names, in %s, the language %s', (language, visit, name) => {
    expect(languageName(language, visit)).toBe(name);
  });
});

// Safari gives the Italian and Spanish names with a capital letter, as written on their own.
describe('the name of a language where Intl writes it with a capital letter', () => {
  const safari: Record<string, string> = { it: 'Italiano', es: 'Italiano', fr: 'Italien', en: 'Italian', de: 'Italienisch' };

  beforeEach(() => {
    jest
      .spyOn(Intl, 'DisplayNames')
      .mockImplementation((locales) => ({ of: () => safari[String(locales)] }) as unknown as Intl.DisplayNames);
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['it', 'italiano'],
    ['es', 'italiano'],
    ['fr', 'italien'],
    ['en', 'Italian'],
    ['de', 'Italienisch'],
  ] as const)('writes it, in %s, as inside a sentence of that language', (language, name) => {
    expect(languageInSentence(language, 'it')).toBe(name);
  });

  it('keeps the capital letter where the name stands alone', () => {
    expect(languageName('it', 'it')).toBe('Italiano');
  });
});
