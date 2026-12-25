import { countValue, COUNT_PATTERN, PRICE_PATTERN, priceCents, priceText } from './priceText';

/** As the browser applies the `pattern` attribute. */
const matches = (pattern: string, text: string) => new RegExp(`^(?:${pattern})$`, 'v').test(text);

const everyCent = Array.from({ length: 10_001 }, (_, cents) => cents);

describe('priceText', () => {
  it.each([
    [0, '0'],
    [5, '0,05'],
    [700, '7'],
    [750, '7,50'],
    [10_000, '100'],
  ])('writes %i cents as %s', (cents, text) => {
    expect(priceText(cents)).toBe(text);
  });
});

describe('priceCents', () => {
  it.each([
    ['7', 700],
    ['7,5', 750],
    ['7,50', 750],
    ['7.50', 750],
    ['0', 0],
    ['007', 700],
    [' 7,05 ', 705],
    ['100,00', 10_000],
    ['0100', 10_000],
  ])('reads «%s» as %i cents', (text, cents) => {
    expect(priceCents(text)).toBe(cents);
  });

  it.each(['', ' ', '-1', '101', '100,01', '7,505', '7,', ',5', '1.000', '7 50', '1e2', 'sette'])(
    'does not accept «%s»',
    (text) => {
      expect(priceCents(text)).toBeUndefined();
      expect(matches(PRICE_PATTERN, text)).toBe(false);
    },
  );

  it('gives back every amount from 0 to 100 euro, to the cent', () => {
    expect(everyCent.map((cents) => priceCents(priceText(cents)))).toEqual(everyCent);
  });

  it('reads every amount written with the point and two decimals', () => {
    const written = everyCent.map((cents) => (cents / 100).toFixed(2));

    expect(written.map(priceCents)).toEqual(everyCent);
    expect(written.every((text) => matches(PRICE_PATTERN, text))).toBe(true);
  });
});

describe('countValue', () => {
  it.each([
    ['1', 1],
    ['16', 16],
    ['100', 100],
    ['007', 7],
    [' 4 ', 4],
  ])('reads «%s» as %i', (text, value) => {
    expect(countValue(text)).toBe(value);
    expect(matches(COUNT_PATTERN, text)).toBe(true);
  });

  it.each(['', ' ', '0', '-1', '101', '1000', '2,5', '2.0', '1e2', 'due'])('does not accept «%s»', (text) => {
    expect(countValue(text)).toBeUndefined();
    expect(matches(COUNT_PATTERN, text)).toBe(false);
  });
});
