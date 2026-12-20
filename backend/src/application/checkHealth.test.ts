import type { DatabasePing } from '../ports/databasePing';
import { checkHealth } from './checkHealth';

const reachableDatabase: DatabasePing = { ping: async () => {} };

const unreachableDatabase: DatabasePing = {
  ping: async () => {
    throw new Error('connection refused');
  },
};

describe('checkHealth', () => {
  it('reports ok when the database answers', async () => {
    await expect(checkHealth(reachableDatabase)).resolves.toEqual({ status: 'ok' });
  });

  it('reports unavailable when the database does not answer', async () => {
    await expect(checkHealth(unreachableDatabase)).resolves.toEqual({ status: 'unavailable' });
  });
});
