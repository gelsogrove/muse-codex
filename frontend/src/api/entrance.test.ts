import { checkEntrance, registerEntrance } from './entrance';

const fetchMock = jest.fn();
const CODE = '7k3m 9qxt 2bfw';
const visit = { start: '10:00', contactName: 'Anna Verdi', participants: 6, guide: null };

const answers = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => body });

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

describe.each([
  ['checkEntrance', checkEntrance, '/api/operator/entrance-checks'],
  ['registerEntrance', registerEntrance, '/api/operator/entrances'],
])('%s', (_, call, path) => {
  it('sends the code in the body only', async () => {
    answers(500);

    await call(CODE);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(path);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ code: CODE });
  });

  it.each([
    [400, { code: 'INVALID_REQUEST' }, { reason: 'unknown-code' }],
    [404, { code: 'BOOKING_NOT_FOUND' }, { reason: 'unknown-code' }],
    // Too long to be a code of the museum: the content of another QR code.
    [413, {}, { reason: 'unknown-code' }],
    [409, { code: 'BOOKING_CANCELLED' }, { reason: 'cancelled' }],
    [
      409,
      { code: 'ALREADY_ENTERED', enteredOn: '2027-01-12', enteredAt: '11:28' },
      { reason: 'already-entered', day: '2027-01-12', time: '11:28' },
    ],
    [
      409,
      { code: 'ENTRANCE_OTHER_DAY', day: '2027-01-12', start: '10:00' },
      { reason: 'other-day', day: '2027-01-12', start: '10:00' },
    ],
    [
      409,
      { code: 'ENTRANCE_OTHER_TIME', day: '2027-01-12', start: '15:00' },
      { reason: 'other-time', day: '2027-01-12', start: '15:00' },
    ],
  ])('tells the refusal of a %i %j', async (status, body, refusal) => {
    answers(status, body);

    expect(await call(CODE)).toEqual({ status: 'refused', refusal });
  });

  it.each([401, 403])('says that the session is over on a %i', async (status) => {
    answers(status);

    expect(await call(CODE)).toEqual({ status: 'expired' });
  });

  it.each([
    [500, {}],
    [409, { code: 'SOMETHING_ELSE' }],
  ])('is unavailable on a %i %j', async (status, body) => {
    answers(status, body);

    expect(await call(CODE)).toEqual({ status: 'unavailable' });
  });

  it('is unavailable without a network', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await call(CODE)).toEqual({ status: 'unavailable' });
  });
});

describe('the answers of success', () => {
  it('gives the visit of a group that can enter', async () => {
    answers(200, visit);

    expect(await checkEntrance(CODE)).toEqual({ status: 'ok', visit });
  });

  it('is unavailable when the answer is not a visit', async () => {
    answers(200, {});

    expect(await checkEntrance(CODE)).toEqual({ status: 'unavailable' });
  });

  it('confirms an entrance registered', async () => {
    answers(204);

    expect(await registerEntrance(CODE)).toEqual({ status: 'ok' });
  });
});
