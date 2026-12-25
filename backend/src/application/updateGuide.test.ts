import { Admin } from '../domain/access';
import { type GuideDetails, GuideNotFound } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';
import { updateGuide } from './updateGuide';

const admin = Admin.from({ username: 'anna', role: 'admin' });

const details: GuideDetails = {
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '333 1234567',
  email: '',
  languages: ['fr'],
  availability: [],
  absences: [],
};

function storeThatFinds(found: boolean): jest.Mocked<GuideStore> {
  return { findAll: jest.fn(), create: jest.fn(), update: jest.fn().mockResolvedValue(found), setActive: jest.fn() };
}

describe('updateGuide', () => {
  it('replaces the details and leaves the state alone', async () => {
    const store = storeThatFinds(true);

    await updateGuide(admin, store, 7, details);

    expect(store.update).toHaveBeenCalledWith(7, details);
    expect(store.setActive).not.toHaveBeenCalled();
  });

  it('refuses a guide that does not exist', async () => {
    await expect(updateGuide(admin, storeThatFinds(false), 7, details)).rejects.toThrow(GuideNotFound);
  });
});
