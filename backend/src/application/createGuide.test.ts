import { Admin } from '../domain/access';
import type { GuideDetails } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';
import { createGuide } from './createGuide';

const admin = Admin.from({ username: 'anna', role: 'admin' });

const details: GuideDetails = {
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [],
  absences: [],
};

describe('createGuide', () => {
  it('saves a new guide as active', async () => {
    const store: jest.Mocked<GuideStore> = {
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      setActive: jest.fn(),
    };

    await createGuide(admin, store, details);

    expect(store.create).toHaveBeenCalledWith({ ...details, active: true });
  });
});
