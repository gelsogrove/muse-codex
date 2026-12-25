import type { Guide, GuideDetails } from '../domain/guides';

export interface GuideStore {
  findAll(): Promise<Guide[]>;
  create(guide: GuideDetails & { active: boolean }): Promise<void>;
  /** Leaves the state as it is. False when there is no such guide. */
  update(id: number, details: GuideDetails): Promise<boolean>;
  /** False when there is no such guide. */
  setActive(id: number, active: boolean): Promise<boolean>;
}
