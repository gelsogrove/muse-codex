import { EventEmitter } from 'node:events';
import { createPool } from './postgresPing';

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

// Nothing connects: the events the driver would raise are raised by hand.
const pool = (max?: number) => createPool('postgres://127.0.0.1:1/unreachable', max);

describe('PostgreSQL pool', () => {
  it('survives the loss of a connection that is in use, and logs it once', () => {
    const connections = pool();
    const client = new EventEmitter();
    connections.emit('connect', client as never);
    const lost = new Error('Connection terminated unexpectedly');

    // Without a listener this would throw, and stop the process.
    client.emit('error', lost);

    expect(log.mock.calls).toEqual([['Database connection lost:', 'Connection terminated unexpectedly']]);
  });

  it('survives the loss of an idle connection', () => {
    expect(() => pool().emit('error', new Error('lost'), {} as never)).not.toThrow();
  });

  it('holds at most the connections asked for', () => {
    expect(pool(3).options.max).toBe(3);
    expect(pool().options.max).toBe(10);
  });
});
