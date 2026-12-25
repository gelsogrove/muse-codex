import type { Admin } from '../domain/access';
import type { GuideDetails } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';

export async function createGuide(admin: Admin, store: GuideStore, details: GuideDetails): Promise<void> {
  await store.create({ ...details, active: true });
}
