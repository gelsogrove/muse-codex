import type { Pool } from 'pg';
import { createPostgresContactEraser } from '../../outbound/postgres/postgresContactEraser';
import { startContactErasure } from './contactErasure';

const HOUR = 60 * 60 * 1000;

// The real eraser on a fake client: what reaches the logs is what the database error leaves.
function start(query: jest.Mock) {
  return startContactErasure(createPostgresContactEraser({ query } as unknown as Pool));
}

/** Lets the run in progress finish. */
const settle = () => jest.advanceTimersByTimeAsync(0);

describe('the timer that erases the old contacts', () => {
  let log: jest.SpyInstance;
  let errors: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2028-03-10T22:30:00Z') });
    log = jest.spyOn(console, 'log').mockImplementation(() => {});
    errors = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('erases at the start, then every hour, with the day of that moment', async () => {
    const query = jest.fn().mockResolvedValue({ rowCount: 0 });
    const stop = start(query);

    expect(query).toHaveBeenCalledTimes(1);
    // 23:30 of the 10th in Rossano.
    expect(query.mock.calls[0][1]).toEqual(['2027-03-10']);

    await jest.advanceTimersByTimeAsync(HOUR - 1);
    expect(query).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1);
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[1][1]).toEqual(['2027-03-11']);
    stop();
  });

  it('logs only how many bookings were erased, and nothing when there were none', async () => {
    const query = jest.fn().mockResolvedValue({ rowCount: 0 }).mockResolvedValueOnce({ rowCount: 3 });
    const stop = start(query);
    await jest.advanceTimersByTimeAsync(HOUR);
    stop();

    expect(log.mock.calls).toEqual([['Contacts erased: 3']]);
    expect(errors).not.toHaveBeenCalled();
  });

  it('logs only the error code of a failed run, and tries again an hour later', async () => {
    const failure = Object.assign(new Error('Failing row contains (Anna Prova, anna.prova@example.com)'), {
      code: '08006',
      detail: 'contact_phone = +39 333 1234567',
    });
    const query = jest.fn().mockResolvedValue({ rowCount: 1 }).mockRejectedValueOnce(failure);
    const stop = start(query);
    await settle();

    expect(errors.mock.calls).toEqual([['Contacts not erased:', 'Booking not saved: 08006']]);
    expect(log).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(HOUR);
    stop();

    expect(query).toHaveBeenCalledTimes(2);
    expect(log.mock.calls).toEqual([['Contacts erased: 1']]);
  });

  it('does not keep the process alive', () => {
    const interval = jest.spyOn(global, 'setInterval');
    const stop = start(jest.fn().mockResolvedValue({ rowCount: 0 }));

    expect((interval.mock.results[0].value as NodeJS.Timeout).hasRef()).toBe(false);
    stop();
  });

  it('stops when asked', async () => {
    const query = jest.fn().mockResolvedValue({ rowCount: 0 });
    start(query)();

    await jest.advanceTimersByTimeAsync(2 * HOUR);

    expect(query).toHaveBeenCalledTimes(1);
  });
});
