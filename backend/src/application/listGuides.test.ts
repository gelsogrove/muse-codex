import { Admin } from '../domain/access';
import type { Guide } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';
import { listGuides } from './listGuides';

const admin = Admin.from({ username: 'anna', role: 'admin' });

function guide(firstName: string, lastName: string, active = true): Guide {
  return {
    id: 1,
    firstName,
    lastName,
    phone: '',
    email: '',
    languages: ['it'],
    active,
    availability: [],
    absences: [],
  };
}

function storeWith(guides: Guide[]): jest.Mocked<GuideStore> {
  return { findAll: jest.fn().mockResolvedValue(guides), create: jest.fn(), update: jest.fn(), setActive: jest.fn() };
}

const names = async (guides: Guide[]) =>
  (await listGuides(admin, storeWith(guides))).map(({ firstName, lastName }) => `${firstName} ${lastName}`);

describe('listGuides', () => {
  it('returns an empty list when there are no guides', async () => {
    await expect(listGuides(admin, storeWith([]))).resolves.toEqual([]);
  });

  it('puts the active guides first, and keeps all their data', async () => {
    const anna = guide('Anna', 'Pugliese', false);
    const luca = guide('Luca', 'Toscano');
    const maria = guide('Maria', 'Rossi');

    await expect(listGuides(admin, storeWith([anna, luca, maria]))).resolves.toEqual([maria, luca, anna]);
  });

  it('orders by last name and first name, whatever the case and the accents', async () => {
    const guides = [
      guide('Ugo', 'Zito'),
      guide('Zoe', 'bianchi'),
      guide('Ada', 'Èsposito'),
      guide('Bruno', 'Bianchi'),
      guide('Carla', 'Ferri'),
    ];

    await expect(names(guides)).resolves.toEqual([
      'Bruno Bianchi',
      'Zoe bianchi',
      'Ada Èsposito',
      'Carla Ferri',
      'Ugo Zito',
    ]);
  });
});
