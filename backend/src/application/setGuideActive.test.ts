import { Admin } from '../domain/access';
import { GuideNotFound } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';
import { setGuideActive } from './setGuideActive';

const admin = Admin.from({ username: 'anna', role: 'admin' });

function storeThatFinds(found: boolean): jest.Mocked<GuideStore> {
  return { findAll: jest.fn(), create: jest.fn(), update: jest.fn(), setActive: jest.fn().mockResolvedValue(found) };
}

describe('setGuideActive', () => {
  it.each([false, true])('saves active %s without touching the details', async (active) => {
    const store = storeThatFinds(true);

    await setGuideActive(admin, store, 7, active);

    expect(store.setActive).toHaveBeenCalledWith(7, active);
    expect(store.update).not.toHaveBeenCalled();
  });

  it('refuses a guide that does not exist', async () => {
    await expect(setGuideActive(admin, storeThatFinds(false), 7, false)).rejects.toThrow(GuideNotFound);
  });
});
