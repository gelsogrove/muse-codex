import request from 'supertest';
import { hashToken } from '../../../domain/access';
import { INITIAL_CALENDAR } from '../../../domain/calendar';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import { type AppDependencies, createApp } from './app';

/** A day far in the future with a booking without a guide: Wednesday 15 January 2098, at 10:00. */
const BOOKED = { day: '2098-01-15', start: '10:00', guideId: null, people: 2 };

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

/** A logged in administrator, and a transaction with the booking and a calendar that only records. */
function setup() {
  const chosen: { day: string; open: boolean }[] = [];
  let settings = INITIAL_CALENDAR;
  const stores = {
    bookings: { findConfirmed: jest.fn(async () => [BOOKED]) },
    calendar: {
      getSettings: async () => settings,
      saveSettings: async (saved: typeof settings) => void (settings = saved),
      findDays: async () => [...chosen],
      saveDay: async (day: string, open: boolean) => void chosen.push({ day, open }),
      deleteDay: async () => {},
    },
  };
  const inTransaction: InTransaction<ChangeStores> = (work) => work(stores as unknown as ChangeStores);
  const accessStore = {
    findSession: async (tokenHash: string) =>
      tokenHash === hashToken('token')
        ? { username: 'anna', role: 'admin', expiresAt: new Date(Date.now() + 60_000) }
        : undefined,
  };
  return createApp({ accessStore, inTransaction } as unknown as AppDependencies);
}

const put = (path: string, body: object) => request(setup()).put(path).set('Cookie', 'session=token').send(body);

describe('a change of the calendar that leaves a booking out', () => {
  it.each([
    ['closing its day', `/admin/calendar/days/${BOOKED.day}`, { open: false }],
    ['a special closure on its day', '/admin/calendar', { ...INITIAL_CALENDAR, specialClosures: ['01-15'] }],
  ])('answers 409 with the days for %s', async (_case, path, body) => {
    const response = await put(path, body);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'DAYS_WITH_BOOKINGS', days: [BOOKED.day] });
    expect(log.mock.calls).toEqual([['Request refused:', 'DAYS_WITH_BOOKINGS']]);
  });

  it('answers 204 when another day is closed', async () => {
    const response = await put('/admin/calendar/days/2098-01-16', { open: false });

    expect(response.status).toBe(204);
  });
});
