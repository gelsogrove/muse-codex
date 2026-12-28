import { verifyPassword } from '../../../domain/password';

const query = jest.fn();
const end = jest.fn();
const createPool = jest.fn(() => ({
  connect: async () => ({ query, release: jest.fn() }),
  end,
}));

jest.mock('../../outbound/postgres/postgresPing', () => ({ createPool }));

const originalArgv = process.argv;
const originalUrl = process.env.DATABASE_URL;

let log: jest.SpyInstance;
let errorLog: jest.SpyInstance;
/** Resolved when the command has printed its error or closed the pool. */
let finished: Promise<void>;

beforeEach(() => {
  jest.clearAllMocks();
  let done: () => void;
  finished = new Promise((resolve) => (done = resolve));
  log = jest.spyOn(console, 'log').mockImplementation(() => {});
  errorLog = jest.spyOn(console, 'error').mockImplementation(() => done());
  query.mockResolvedValue({ rows: [{ id: 9 }] });
  // The reason of a failure is printed after the pool is closed: wait one more turn.
  end.mockImplementation(async () => {
    setImmediate(done);
  });
  process.env.DATABASE_URL = 'postgres://fake';
});

afterEach(() => {
  log.mockRestore();
  errorLog.mockRestore();
  process.argv = originalArgv;
  process.env.DATABASE_URL = originalUrl;
  if (originalUrl === undefined) {
    delete process.env.DATABASE_URL;
  }
  process.exitCode = undefined;
});

/** Runs the command as `node <command>.js ...args` would, and waits for it to end. */
async function run(command: 'createOperator' | 'createAdmin', ...args: string[]) {
  process.argv = ['node', `${command}.js`, ...args];
  await jest.isolateModulesAsync(async () => {
    await import(`./${command}`);
  });
  await finished;
}

describe.each([
  ['createOperator' as const, 'operator', 'oscar'],
  ['createAdmin' as const, 'admin', 'anna'],
])('%s command', (command, role, username) => {
  it('saves the hash of the password that it prints once', async () => {
    await run(command, username);

    const [, [sql, [savedUsername, hash]]] = query.mock.calls;
    expect(sql).toContain(`'${role}'`);
    expect(savedUsername).toBe(username);
    expect(log).toHaveBeenCalledTimes(1);
    const prefix = `Password of "${username}", shown only once: `;
    const output: string = log.mock.calls[0][0];
    expect(output.startsWith(prefix)).toBe(true);
    await expect(verifyPassword(output.slice(prefix.length), hash)).resolves.toBe(true);
    expect(end).toHaveBeenCalled();
  });

  it('tells how to use it without a username, and opens no connection', async () => {
    await run(command);

    expect(errorLog).toHaveBeenCalledWith(`Usage: ${command} <username>, at most 100 characters`);
    expect(createPool).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });

  it('needs the address of the database', async () => {
    delete process.env.DATABASE_URL;

    await run(command, username);

    expect(errorLog).toHaveBeenCalledWith('DATABASE_URL is not set: see README.md');
    expect(createPool).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });

  it('prints only the reason of a failure, and closes the pool', async () => {
    query.mockImplementation(async (sql: string) => ({ rows: sql.includes('INSERT') ? [] : [{ id: 9 }] }));

    await run(command, username);

    expect(errorLog).toHaveBeenCalledWith(`"${username}" exists with another role: nothing was changed`);
    expect(log).not.toHaveBeenCalled();
    expect(end).toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
