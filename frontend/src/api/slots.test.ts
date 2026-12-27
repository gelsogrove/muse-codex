import { fetchSlots } from './slots';

const luisa = { id: 7, name: 'Luisa', language: 'it' };
const days = [
  { day: '2027-01-12', slots: [{ start: '10:00', guides: [luisa] }, { start: '11:30', guides: [] }] },
  { day: '2027-01-13', slots: [] },
];

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

const withSlot = (slot: unknown) => [{ day: '2027-01-12', slots: [slot] }];
const withGuide = (guide: unknown) => withSlot({ start: '10:00', guides: [guide] });

describe('fetchSlots', () => {
  it('reads the days that can be booked, with the free guides of each time', async () => {
    respondWith(200, days);

    await expect(fetchSlots()).resolves.toEqual({ status: 'ok', data: days });
    expect(global.fetch).toHaveBeenCalledWith('/api/slots', { signal: expect.any(AbortSignal) });
  });

  it.each([400, 401, 403, 500])('is unavailable on status %i', async (status) => {
    respondWith(status);

    await expect(fetchSlots()).resolves.toEqual({ status: 'unavailable' });
  });

  it.each([
    {},
    [],
    [null],
    [{ day: '2027-01-12' }],
    withSlot('10:00'),
    withSlot(null),
    withSlot({ guides: [] }),
    withSlot({ start: '10:00' }),
    withSlot({ start: '10:00', languages: ['it'] }),
    withSlot({ start: '10:00', guides: 'Luisa' }),
    withGuide(null),
    withGuide({ name: 'Luisa', language: 'it' }),
    withGuide({ ...luisa, id: '7' }),
    withGuide({ ...luisa, name: undefined }),
    withGuide({ ...luisa, language: 'pt' }),
  ])('is unavailable when the answer is %j', async (body) => {
    respondWith(200, body);

    await expect(fetchSlots()).resolves.toEqual({ status: 'unavailable' });
  });

  it('is unavailable when the API cannot be reached', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(fetchSlots()).resolves.toEqual({ status: 'unavailable' });
  });
});

describe('the seats left of a time', () => {
  it('are read when the server sends them', async () => {
    const body = withSlot({ start: '10:00', guides: [], seatsLeft: 3 });
    respondWith(200, body);

    await expect(fetchSlots()).resolves.toEqual({ status: 'ok', data: body });
  });

  it('make the answer unavailable when they are not a whole number', async () => {
    respondWith(200, withSlot({ start: '10:00', guides: [], seatsLeft: '3' }));

    await expect(fetchSlots()).resolves.toEqual({ status: 'unavailable' });
  });
});
