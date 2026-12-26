import { bookingTotal, INITIAL_PRICES, priceBooking, type PriceList } from './pricing';

const prices: PriceList = { full: 700, reduced: 500, youth: 400, school: 300, guideFee: 500 };

describe('booking total', () => {
  it('adds ticket prices and a guide fee per person', () => {
    const lines = priceBooking({ full: 3, reduced: 1 }, prices);

    expect(bookingTotal(lines)).toBe(4600);
  });

  it('charges the tickets only when there is no guide', () => {
    const lines = priceBooking({ full: 3, reduced: 1, disability: 2 }, prices);

    expect(bookingTotal(lines, false)).toBe(2600);
  });

  it('charges nothing for children under 7', () => {
    const lines = priceBooking({ full: 3, reduced: 1, childUnder7: 2 }, prices);

    expect(bookingTotal(lines)).toBe(4600);
  });

  it('charges only the guide fee for a person with a disability and their companion', () => {
    const lines = priceBooking({ full: 3, reduced: 1, disability: 2 }, prices);

    expect(bookingTotal(lines)).toBe(5600);
  });

  it('keeps the prices of the moment the booking was made', () => {
    const priceList: PriceList = { ...prices };
    const group = { full: 3, reduced: 1 };
    const lines = priceBooking(group, priceList);

    Object.assign(priceList, { full: 900, reduced: 600, guideFee: 600 });

    expect(bookingTotal(lines)).toBe(4600);
    expect(bookingTotal(priceBooking(group, priceList))).toBe(5700);
  });

  it('keeps the price of every tariff, even without participants', () => {
    const lines = priceBooking({ full: 4 }, prices);

    expect(lines).toEqual([
      { tariff: 'full', participants: 4, ticketPrice: 700, guideFee: 500 },
      { tariff: 'reduced', participants: 0, ticketPrice: 500, guideFee: 500 },
      { tariff: 'youth', participants: 0, ticketPrice: 400, guideFee: 500 },
      { tariff: 'school', participants: 0, ticketPrice: 300, guideFee: 500 },
      { tariff: 'childUnder7', participants: 0, ticketPrice: 0, guideFee: 0 },
      { tariff: 'disability', participants: 0, ticketPrice: 0, guideFee: 500 },
    ]);
  });

  it('uses the initial museum prices', () => {
    const lines = priceBooking({ full: 1, reduced: 1, youth: 1, school: 1 }, INITIAL_PRICES);

    expect(bookingTotal(lines)).toBe(3900);
  });
});
