import type { Admin } from '../domain/access';
import type { Guide } from '../domain/guides';
import type { GuideStore } from '../ports/guideStore';

// Not in the database: its order of case and accents depends on how it was installed.
const byName = new Intl.Collator('it', { sensitivity: 'base' });

/** The active guides first, then by last name and first name. */
export async function listGuides(admin: Admin, store: GuideStore): Promise<Guide[]> {
  const guides = await store.findAll();
  return [...guides].sort(
    (a, b) =>
      Number(b.active) - Number(a.active) ||
      byName.compare(a.lastName, b.lastName) ||
      byName.compare(a.firstName, b.firstName),
  );
}
