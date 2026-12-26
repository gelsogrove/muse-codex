import { fetchBooking, fetchBookings } from './adminBookings';

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

const options = { signal: expect.any(AbortSignal) };
const detail = { id: 41, payment: { tickets: [] } };

describe('fetchBookings', () => {
  it('reads the bookings of a day', async () => {
    respondWith(200, [{ id: 41 }]);

    await expect(fetchBookings('2027-01-12')).resolves.toEqual({ status: 'ok', data: [{ id: 41 }] });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/bookings?day=2027-01-12', options);
  });

  it.each([
    [200, 'unavailable'],
    [400, 'unavailable'],
    [401, 'expired'],
    [403, 'expired'],
    [500, 'unavailable'],
  ])('reads status %i without a list as %s', async (status, expected) => {
    respondWith(status);

    await expect(fetchBookings('2027-01-12')).resolves.toEqual({ status: expected });
  });
});

describe('fetchBooking', () => {
  it('reads one booking', async () => {
    respondWith(200, detail);

    await expect(fetchBooking(41)).resolves.toEqual({ status: 'ok', data: detail });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/bookings/41', options);
  });

  it.each([
    [200, 'unavailable'],
    [401, 'expired'],
    [403, 'expired'],
    [404, 'not-found'],
    [500, 'unavailable'],
  ])('reads status %i without a booking as %s', async (status, expected) => {
    respondWith(status);

    await expect(fetchBooking(41)).resolves.toEqual({ status: expected });
  });

  it('is unavailable without an answer', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(fetchBooking(41)).resolves.toEqual({ status: 'unavailable' });
  });
});
