import { rememberLanguage, startingLanguage } from './preference';

const browser = (code: string) => jest.spyOn(navigator, 'language', 'get').mockReturnValue(code);
const broken = () => {
  throw new Error('SecurityError');
};

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

describe('the language of the page', () => {
  it('starts from the browser', () => {
    browser('de-CH');

    expect(startingLanguage()).toBe('de');
  });

  it('is the one chosen before, when there is one', () => {
    browser('de-CH');

    rememberLanguage('it');

    expect(startingLanguage()).toBe('it');
  });

  it('starts from the browser when what was saved is not one of the five', () => {
    browser('fr-FR');
    localStorage.setItem('interfaceLanguage', 'pt');

    expect(startingLanguage()).toBe('fr');
  });

  it('does without the storage of the browser when it cannot be used', () => {
    browser('es-ES');
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(broken);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(broken);

    expect(() => rememberLanguage('it')).not.toThrow();
    expect(startingLanguage()).toBe('es');
  });
});
