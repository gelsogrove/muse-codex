import type { Admin } from '../domain/access';
import { type GuideDetails, GuideNotFound } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';

export async function updateGuide(admin: Admin, store: GuideStore, id: number, details: GuideDetails): Promise<void> {
  if (!(await store.update(id, details))) {
    throw new GuideNotFound();
  }
}
