import { Forbidden, Operator } from './access';

describe('operator', () => {
  it('recognises an operator', () => {
    expect(Operator.from({ username: 'oscar', role: 'operator' }).username).toBe('oscar');
  });

  it('cannot be replaced by a plain object', () => {
    const forOperators = (operator: Operator) => operator.username;

    // @ts-expect-error only Operator.from can prove that the role was checked
    forOperators({ username: 'x' });
  });

  it('refuses a user with another role', () => {
    expect(() => Operator.from({ username: 'anna', role: 'admin' })).toThrow(Forbidden);
  });
});
