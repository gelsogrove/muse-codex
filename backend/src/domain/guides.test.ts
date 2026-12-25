import { GuideNotFound, LANGUAGES } from './guides';

describe('guides', () => {
  it('speak only the five languages of the museum', () => {
    expect(LANGUAGES).toEqual(['it', 'en', 'es', 'fr', 'de']);
  });

  it('has its own error for a guide that does not exist', () => {
    expect(new GuideNotFound()).toBeInstanceOf(Error);
  });
});
