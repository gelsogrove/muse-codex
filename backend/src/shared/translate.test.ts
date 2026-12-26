import de from './de';
import en from './en';
import es from './es';
import fr from './fr';
import it_ from './it';
import { interfaceLanguage, plural, translate } from './translate';

describe('interfaceLanguage', () => {
  it.each([
    ['it-IT', 'it'],
    ['it', 'it'],
    ['en-US', 'en'],
    ['es-AR', 'es'],
    ['fr-CA', 'fr'],
    ['DE-ch', 'de'],
    ['pt-BR', 'en'],
    ['zh-Hans-CN', 'en'],
    ['', 'en'],
  ])('reads the browser language "%s" as %s', (browser, expected) => {
    expect(interfaceLanguage(browser)).toBe(expected);
  });
});

describe('the translation files', () => {
  it.each([
    ['it', it_],
    ['es', es],
    ['fr', fr],
    ['de', de],
  ])('%s has the same keys as English, all with a text', (_language, messages) => {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(en).sort());
    expect(Object.values(messages).filter((text) => !text.trim())).toEqual([]);
  });

  it.each([
    ['it', it_],
    ['es', es],
    ['fr', fr],
    ['de', de],
  ])('%s has the same places to fill in as English', (_language, messages) => {
    const places = (texts: Record<string, string>) =>
      Object.keys(en).map((key) => (texts[key].match(/\{\w+\}/g) ?? []).sort());

    expect(places(messages)).toEqual(places(en));
  });
});

describe('the French texts', () => {
  it('have a narrow no-break space before the two-part signs and inside the quotes', () => {
    const wrong = Object.values(fr).filter((text) => /(?<!\u202f)[?!;:»]|«(?!\u202f)/.test(text));

    expect(wrong).toEqual([]);
  });
});

describe('translate', () => {
  it('writes a text in the language asked', () => {
    expect(translate('de', 'calendar.previousMonth')).toBe('Vorheriger Monat');
  });

  it('fills in the values', () => {
    expect(translate('en', 'calendar.noVisitsDay', { day: 'Monday' })).toBe('Monday, no visits available');
  });
});

describe('plural', () => {
  it.each([
    ['it', 1, '1 persona'],
    ['it', 4, '4 persone'],
    // In French zero is singular.
    ['fr', 0, '0 personne'],
    ['en', 0, '0 people'],
  ] as const)('writes, in %s, %i', (language, count, text) => {
    expect(plural(language, count, 'people.one', 'people.other')).toBe(text);
  });
});
