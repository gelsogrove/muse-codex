import { TARIFFS, type Participants } from './pricing';

export interface GroupLimits {
  min: number;
  max: number;
}

export const INITIAL_GROUP_LIMITS: GroupLimits = { min: 4, max: 16 };

export class InvalidGroupLimits extends Error {}

export function checkGroupLimits({ min, max }: GroupLimits): void {
  if (min > max) {
    throw new InvalidGroupLimits('The minimum is higher than the maximum');
  }
}

export type GroupSizeError = 'GROUP_SIZE_OUT_OF_LIMITS';

export function checkGroupSize(
  participants: Participants,
  limits: GroupLimits,
  // Only an administrator use case passes this, after checking the permissions.
  confirmedByAdmin = false,
): GroupSizeError | null {
  const size = TARIFFS.reduce((total, tariff) => total + (participants[tariff] ?? 0), 0);
  // Written as a positive check, so a sum that is not a number is rejected too.
  const withinLimits = size >= limits.min && size <= limits.max;

  return withinLimits || confirmedByAdmin ? null : 'GROUP_SIZE_OUT_OF_LIMITS';
}
