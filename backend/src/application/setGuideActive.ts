import type { Admin } from '../domain/access';
import { GuideNotFound } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';

/** A guide is never deleted: it is deactivated, and can be activated again. */
export async function setGuideActive(admin: Admin, store: GuideStore, id: number, active: boolean): Promise<void> {
  if (!(await store.setActive(id, active))) {
    throw new GuideNotFound();
  }
}
