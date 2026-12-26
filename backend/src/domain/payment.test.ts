import { paymentItems } from './payment';
import { bookingTotal, INITIAL_PRICES, priceBooking, TARIFFS, type Participants } from './pricing';

const sumOf = ({ tickets, guideFee }: ReturnType<typeof paymentItems>) =>
  tickets.reduce((total, { amount }) => total + amount, 0) + (guideFee?.amount ?? 0);

// Every set of tariffs, each with a different number of people, with and without a guide.
const combinations = Array.from({ length: 2 ** TARIFFS.length }, (_, mask) =>
  Object.fromEntries(TARIFFS.flatMap((tariff, index) => (mask & (1 << index) ? [[tariff, index + 1]] : []))),
).flatMap((participants: Participants) => [
  [participants, true] as const,
  [participants, false] as const,
]);

describe('the items of a payment', () => {
  it('lists the tickets per tariff, without the tariffs nobody has, and the guide fee', () => {
    const lines = priceBooking({ full: 3, reduced: 1 }, INITIAL_PRICES);

    expect(paymentItems(lines, true)).toEqual({
      tickets: [
        { tariff: 'full', people: 3, price: 700, amount: 2100 },
        { tariff: 'reduced', people: 1, price: 500, amount: 500 },
      ],
      guideFee: { people: 4, price: 500, amount: 2000 },
    });
  });

  it('has no guide fee without a guide, although the lines keep it', () => {
    const lines = priceBooking({ full: 2 }, INITIAL_PRICES);

    expect(paymentItems(lines, false)).toEqual({
      tickets: [{ tariff: 'full', people: 2, price: 700, amount: 1400 }],
      guideFee: null,
    });
  });

  it('does not ask the guide fee for children under 7', () => {
    const lines = priceBooking({ full: 1, childUnder7: 2 }, INITIAL_PRICES);

    expect(paymentItems(lines, true)).toEqual({
      tickets: [
        { tariff: 'full', people: 1, price: 700, amount: 700 },
        { tariff: 'childUnder7', people: 2, price: 0, amount: 0 },
      ],
      guideFee: { people: 1, price: 500, amount: 500 },
    });
  });

  it('asks the guide fee to people with a disability, whose ticket is free', () => {
    const lines = priceBooking({ disability: 2 }, INITIAL_PRICES);

    expect(paymentItems(lines, true)).toEqual({
      tickets: [{ tariff: 'disability', people: 2, price: 0, amount: 0 }],
      guideFee: { people: 2, price: 500, amount: 1000 },
    });
  });

  it('keeps the prices saved in the booking, not the current ones', () => {
    const lines = priceBooking({ youth: 2 }, { ...INITIAL_PRICES, youth: 150, guideFee: 90 });

    expect(paymentItems(lines, true)).toEqual({
      tickets: [{ tariff: 'youth', people: 2, price: 150, amount: 300 }],
      guideFee: { people: 2, price: 90, amount: 180 },
    });
  });

  it.each(combinations)('adds up to the total saved: %j, guide %s', (participants, withGuide) => {
    const lines = priceBooking(participants, INITIAL_PRICES);

    expect(sumOf(paymentItems(lines, withGuide))).toBe(bookingTotal(lines, withGuide));
  });
});
