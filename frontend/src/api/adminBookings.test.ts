import {
  cancelBooking,
  changeAdminBooking,
  createAdminBooking,
  fetchBooking,
  fetchBookingOptions,
  fetchBookings,
  type AdminBookingRequest,
} from './adminBookings';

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

const request: AdminBookingRequest = {
  requestId: '3f8b2c1a-5d4e-4f6a-9b7c-8d9e0f1a2b3c',
  day: '2027-01-12',
  start: '10:00',
  participants: { school: 25 },
  contact: { name: 'Scuola Esempio', email: '', phone: '+39 000 0000000' },
  total: 7500,
};

describe('fetchBookingOptions', () => {
  const body = { slots: [], tariffs: [{ tariff: 'full' }], groupLimits: { min: 1, max: 16 } };

  it('reads what can be booked on a day', async () => {
    respondWith(200, body);

    await expect(fetchBookingOptions('2027-01-12')).resolves.toEqual({ status: 'ok', data: body });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/booking-options?day=2027-01-12', options);
  });

  it.each([
    [200, 'unavailable'],
    [401, 'expired'],
    [500, 'unavailable'],
  ])('reads status %i without them as %s', async (status, expected) => {
    respondWith(status);

    await expect(fetchBookingOptions('2027-01-12')).resolves.toEqual({ status: expected });
  });
});

describe('createAdminBooking', () => {
  it.each([
    [201, false],
    [200, true],
  ])('reads status %i as the booking made, already before: %s', async (status, alreadyMade) => {
    respondWith(status, { id: 43 });

    await expect(createAdminBooking(request)).resolves.toEqual({ status: 'ok', id: 43, alreadyMade });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    [400, { code: 'GROUP_SIZE_OUT_OF_LIMITS' }, 'GROUP_SIZE_OUT_OF_LIMITS'],
    [409, { code: 'SLOT_NOT_AVAILABLE' }, 'SLOT_NOT_AVAILABLE'],
    [409, { code: 'GUIDE_NOT_AVAILABLE' }, 'GUIDE_NOT_AVAILABLE'],
    [409, { code: 'TOTAL_CHANGED' }, 'TOTAL_CHANGED'],
    [400, { code: 'INVALID_REQUEST' }, 'rejected'],
    [401, {}, 'expired'],
    [403, {}, 'expired'],
    [500, {}, 'unknown'],
    [201, {}, 'unknown'],
  ])('reads status %i with %j as %s', async (status, answer, expected) => {
    respondWith(status, answer);

    await expect(createAdminBooking(request)).resolves.toEqual({ status: expected });
  });

  it('does not know the outcome without an answer', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(createAdminBooking(request)).resolves.toEqual({ status: 'unknown' });
  });
});

describe('the seats of a time', () => {
  it('make the options unavailable when a time has none', async () => {
    respondWith(200, { slots: [{ start: '10:00', guides: [] }], tariffs: [], groupLimits: { min: 1, max: 16 } });

    await expect(fetchBookingOptions('2027-01-12')).resolves.toEqual({ status: 'unavailable' });
  });

  it('can be refused as not enough', async () => {
    respondWith(409, { code: 'NOT_ENOUGH_SEATS' });

    await expect(createAdminBooking(request)).resolves.toEqual({ status: 'NOT_ENOUGH_SEATS' });
  });
});

describe('cancelBooking', () => {
  it('asks for the booking to be cancelled', async () => {
    respondWith(204);

    await expect(cancelBooking(41)).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/admin/bookings/41/status',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) }),
    );
  });

  it.each([
    [404, { code: 'BOOKING_NOT_FOUND' }, 'not-found'],
    [409, { code: 'VISIT_ALREADY_STARTED' }, 'started'],
    [401, {}, 'expired'],
    [403, {}, 'expired'],
    [500, {}, 'unavailable'],
  ])('reads status %i as %s', async (status, body, expected) => {
    respondWith(status, body);

    await expect(cancelBooking(41)).resolves.toBe(expected);
  });

  it('does not know the outcome without an answer', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(cancelBooking(41)).resolves.toBe('unavailable');
  });
});

describe('fetchBookingOptions for a booking being changed', () => {
  it('asks to leave it out of the count', async () => {
    respondWith(200, { slots: [], tariffs: [], groupLimits: { min: 1, max: 16 } });

    await fetchBookingOptions('2027-01-12', 41);

    expect(global.fetch).toHaveBeenCalledWith('/api/admin/booking-options?day=2027-01-12&booking=41', options);
  });
});

describe('changeAdminBooking', () => {
  const { day, start, participants, contact, total } = request;
  const change = { day, start, participants, contact, total };

  it('sends the whole booking', async () => {
    respondWith(204);

    await expect(changeAdminBooking(41, change)).resolves.toEqual({ status: 'ok' });
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/admin/bookings/41',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify(change) }),
    );
  });

  it.each([
    [400, 'INVALID_REQUEST', 'rejected'],
    [400, 'GROUP_SIZE_OUT_OF_LIMITS', 'GROUP_SIZE_OUT_OF_LIMITS'],
    [404, 'BOOKING_NOT_FOUND', 'not-found'],
    [409, 'BOOKING_CANCELLED', 'cancelled'],
    [409, 'SLOT_NOT_AVAILABLE', 'SLOT_NOT_AVAILABLE'],
    [409, 'NOT_ENOUGH_SEATS', 'NOT_ENOUGH_SEATS'],
    [409, 'GUIDE_NOT_AVAILABLE', 'GUIDE_NOT_AVAILABLE'],
    [409, 'TOTAL_CHANGED', 'TOTAL_CHANGED'],
    [401, '', 'expired'],
    [403, '', 'expired'],
    [500, '', 'unknown'],
  ])('reads status %i with code «%s» as %s', async (status, code, expected) => {
    respondWith(status, { code });

    await expect(changeAdminBooking(41, change)).resolves.toEqual({ status: expected });
  });

  it('does not know the outcome without an answer', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(changeAdminBooking(41, change)).resolves.toEqual({ status: 'unknown' });
  });
});
