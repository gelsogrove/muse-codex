import { withoutBooking } from './bookings';
import { bookingTotal, INITIAL_PRICES, priceBooking, withParticipants } from './pricing';

const slot = { day: '2027-01-13', start: '10:00' };

describe('the booked seats without the booking being changed', () => {
  const booked = [
    { ...slot, guideId: 7, people: 10 },
    { ...slot, guideId: null, people: 30 },
    { ...slot, start: '11:30', guideId: null, people: 5 },
  ];

  it('frees the guide of a guided booking, the only one of that guide in the slot', () => {
    expect(withoutBooking(booked, { ...slot, guideId: 7, people: 10 })).toEqual(booked.slice(1));
  });

  it('takes only its own people from the visits without a guide', () => {
    expect(withoutBooking(booked, { ...slot, guideId: null, people: 12 })).toEqual([
      booked[0],
      { ...slot, guideId: null, people: 18 },
      booked[2],
    ]);
  });

  it('changes nothing for a booking of another day', () => {
    expect(withoutBooking(booked, { ...slot, day: '2027-01-14', guideId: 7, people: 10 })).toEqual(booked);
  });
});

describe('new people at the prices of a saved booking', () => {
  const saved = priceBooking({ full: 3 }, INITIAL_PRICES);

  it('keeps every unit price, also of a tariff nobody had', () => {
    const lines = withParticipants(saved, { reduced: 2 });

    expect(lines).toEqual(priceBooking({ reduced: 2 }, INITIAL_PRICES));
    expect(bookingTotal(lines)).toBe(2000);
    expect(saved[0].participants).toBe(3);
  });
});
