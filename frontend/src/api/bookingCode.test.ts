import { createBooking, type BookingRequest } from './bookings';

const request: BookingRequest = {
  requestId: '11111111-1111-4111-8111-111111111111',
  day: '2027-01-12',
  start: '10:00',
  participants: { full: 4 },
  contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
  total: 2800,
};
const booking = { day: '2027-01-12', start: '10:00', language: null, participants: 4, total: 2800, guideName: null };

function respondWith(body: unknown) {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 201, json: async () => body });
}

describe('the code of a new booking', () => {
  it('comes with the confirmation', async () => {
    const confirmation = { ...booking, code: '7K3M-9QXT-2BFW' };
    respondWith(confirmation);

    await expect(createBooking(request)).resolves.toEqual({ status: 'ok', booking: confirmation, alreadyMade: false });
  });

  // Without a code there is nothing to show at the entrance: the outcome is as good as not read.
  it.each([
    ['is missing', undefined],
    ['is not a text', 12],
    ['has no dashes', '7K3M9QXT2BFW'],
    ['has a letter that is never used', '7K3M-9QXT-2BFU'],
    ['is too long', '7K3M-9QXT-2BFW1'],
  ])('leaves the outcome unknown when it %s', async (_case, code) => {
    respondWith({ ...booking, code });

    await expect(createBooking(request)).resolves.toEqual({ status: 'unknown' });
  });
});
