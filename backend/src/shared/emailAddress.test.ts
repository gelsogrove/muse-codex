import { isEmail } from './emailAddress';

describe('isEmail', () => {
  it.each([
    'anna@example.com',
    'Anna.Prova+museo@mail.example.co.uk',
    "d'angelo@example.it",
    'a!#$%&*/=?^_`{|}~-z@example.com',
    'anna@città.it',
    'anna@MÜNCHEN.de',
    'anna@xn--citt-3na.it',
    `${'a'.repeat(249)}@b.it`,
  ])('accepts %s', (address) => {
    expect(isEmail(address)).toBe(true);
  });

  it.each([
    'àngela@example.com',
    'anna@exam_ple.com',
    'anna@example%2ecom',
    'anna@ｅxample.com',
    'anna@example。com',
    'anna@example..com',
    'anna@.example.com',
    'anna@example.com.',
    'anna',
    '@example.com',
    'anna@',
    'a@b@c',
    'a b@example.com',
    `${'a'.repeat(250)}@b.it`,
  ])('refuses %j', (address) => {
    expect(isEmail(address)).toBe(false);
  });
});
