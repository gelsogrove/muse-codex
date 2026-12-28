import { verifyPassword } from '../domain/password';
import type { OperatorStore } from '../ports/accessStore';
import { createOperator } from './createOperator';

function fakeStore(): jest.Mocked<OperatorStore> {
  return { saveOperator: jest.fn() };
}

describe('createOperator', () => {
  it('saves only the hash of the 128 bit password it returns', async () => {
    const store = fakeStore();

    const password = await createOperator(store, 'oscar');

    const [username, hash] = store.saveOperator.mock.calls[0];
    expect(Buffer.from(password, 'base64url')).toHaveLength(16);
    expect(username).toBe('oscar');
    expect(hash).not.toContain(password);
    await expect(verifyPassword(password, hash)).resolves.toBe(true);
  });

  it('generates a different password every time', async () => {
    const store = fakeStore();

    await expect(createOperator(store, 'oscar')).resolves.not.toBe(await createOperator(store, 'oscar'));
  });
});
