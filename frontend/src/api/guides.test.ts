import { createGuide, fetchGuides, setGuideActive, updateGuide, type GuideDetails } from './guides';

const details: GuideDetails = {
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: 'maria@example.com',
  languages: ['it'],
  availability: [],
  absences: [],
};

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

function fail() {
  global.fetch = jest.fn().mockRejectedValue(new Error('network error'));
}

const sent = (method: string, body: unknown) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal: expect.any(AbortSignal),
});

const writes: [string, () => Promise<string>][] = [
  ['createGuide', () => createGuide(details)],
  ['updateGuide', () => updateGuide(7, details)],
  ['setGuideActive', () => setGuideActive(7, false)],
];

describe('fetchGuides', () => {
  it('reads the guides', async () => {
    const guides = [{ ...details, id: 7, active: true }];
    respondWith(200, guides);

    await expect(fetchGuides()).resolves.toEqual({ status: 'ok', data: guides });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/guides', { signal: expect.any(AbortSignal) });
  });

  it.each([
    [200, 'unavailable'],
    [401, 'expired'],
    [403, 'expired'],
    [500, 'unavailable'],
  ])('reads status %i without a list as %s', async (status, expected) => {
    respondWith(status);

    await expect(fetchGuides()).resolves.toEqual({ status: expected });
  });

  it('is unavailable when the API cannot be reached', async () => {
    fail();

    await expect(fetchGuides()).resolves.toEqual({ status: 'unavailable' });
  });
});

describe('writing a guide', () => {
  it('creates a guide, with the data only in the body', async () => {
    respondWith(201);

    await expect(createGuide(details)).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/guides', sent('POST', details));
  });

  it('replaces the data of a guide', async () => {
    respondWith(204);

    await expect(updateGuide(7, details)).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/guides/7', sent('PUT', details));
  });

  it('changes the state of a guide', async () => {
    respondWith(204);

    await expect(setGuideActive(7, false)).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/guides/7/active', sent('PUT', { active: false }));
  });

  it.each([
    [400, 'rejected'],
    [404, 'rejected'],
    [401, 'expired'],
    [403, 'expired'],
    [500, 'unconfirmed'],
    [502, 'unconfirmed'],
  ])('reads status %i as %s', async (status, expected) => {
    respondWith(status);

    await expect(updateGuide(7, details)).resolves.toBe(expected);
  });

  it.each(writes)('%s is not confirmed when the API does not answer', async (_name, write) => {
    fail();

    await expect(write()).resolves.toBe('unconfirmed');
  });
});
