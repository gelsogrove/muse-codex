import { createBooking, type BookingRequest } from './bookings';

const request: BookingRequest = {
  requestId: '11111111-1111-4111-8111-111111111111',
  day: '2027-01-12',
  start: '10:00',
  guideId: 7,
  language: 'it',
  participants: { full: 4 },
  contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
  total: 4800,
};
const booking = { day: '2027-01-12', start: '10:00', language: 'it', participants: 4, total: 4800, guideName: 'Maria', code: '7K3M-9QXT-2BFW' };

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

describe('createBooking', () => {
  it.each([
    ['made now', 201, false],
    ['already made by an earlier request', 200, true],
  ])('sends the booking and reads the confirmation of one %s', async (_case, status, alreadyMade) => {
    respondWith(status, booking);

    await expect(createBooking(request)).resolves.toEqual({ status: 'ok', booking, alreadyMade });
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/bookings',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(request) }),
    );
  });

  it.each([
    [409, 'SLOT_NOT_AVAILABLE'],
    [409, 'GUIDE_NOT_AVAILABLE'],
    [409, 'TOTAL_CHANGED'],
    [409, 'BOOKING_CANCELLED'],
    [400, 'GROUP_SIZE_OUT_OF_LIMITS'],
  ])('tells apart the refusal %i %s', async (status, code) => {
    respondWith(status, { code });

    await expect(createBooking(request)).resolves.toEqual({ status: code });
  });

  it('reads the confirmation of a visit without a guide', async () => {
    const unguided = { ...booking, language: null, guideName: null };
    respondWith(201, unguided);

    await expect(createBooking(request)).resolves.toEqual({ status: 'ok', booking: unguided, alreadyMade: false });
  });

  it('is rejected on an invalid request', async () => {
    respondWith(400, { code: 'INVALID_REQUEST' });

    await expect(createBooking(request)).resolves.toEqual({ status: 'rejected' });
  });

  // The server may have saved the booking: the outcome is not known.
  it.each([
    ['the server fails', 500, { code: 'INTERNAL_ERROR' }],
    ['a proxy gives up', 504, {}],
    // Only 400 and 409 say that the booking does not exist.
    ['a proxy refuses the request', 413, {}],
    ['the confirmation cannot be read', 201, {}],
  ])('is unknown when %s', async (_case, status, body) => {
    respondWith(status, body);

    await expect(createBooking(request)).resolves.toEqual({ status: 'unknown' });
  });

  it('is unknown when there is no answer', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(createBooking(request)).resolves.toEqual({ status: 'unknown' });
  });
});
