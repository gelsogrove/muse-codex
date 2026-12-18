export interface GroupSizeLimits {
  min: number;
  max: number;
}

export type GroupSizeResult =
  | { ok: true }
  | { ok: false; code: 'GROUP_TOO_SMALL' | 'GROUP_TOO_LARGE' };

/**
 * Checks that a group size is within the configured limits (R-04).
 * Returns a domain error code; the HTTP mapping is done by the inbound adapter.
 */
export function validateGroupSize(size: number, limits: GroupSizeLimits): GroupSizeResult {
  if (size < limits.min) {
    return { ok: false, code: 'GROUP_TOO_SMALL' };
  }
  if (size > limits.max) {
    return { ok: false, code: 'GROUP_TOO_LARGE' };
  }
  return { ok: true };
}
