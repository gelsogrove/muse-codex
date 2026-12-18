import { validateGroupSize } from './groupSize';

describe('validateGroupSize', () => {
  const limits = { min: 4, max: 16 };

  it('accepts a group at the minimum size', () => {
    expect(validateGroupSize(4, limits)).toEqual({ ok: true });
  });

  it('accepts a group at the maximum size', () => {
    expect(validateGroupSize(16, limits)).toEqual({ ok: true });
  });

  it('rejects a group smaller than the minimum', () => {
    expect(validateGroupSize(3, limits)).toEqual({ ok: false, code: 'GROUP_TOO_SMALL' });
  });

  it('rejects a group larger than the maximum', () => {
    expect(validateGroupSize(17, limits)).toEqual({ ok: false, code: 'GROUP_TOO_LARGE' });
  });
});
