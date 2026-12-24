import type { Response } from 'express';
import { Admin, Unauthenticated } from '../../../domain/access';

/** The administrator checked by the router, to pass to the use cases. */
export function adminOf(response: Response): Admin {
  const { admin } = response.locals;
  if (!(admin instanceof Admin)) {
    throw new Unauthenticated();
  }
  return admin;
}
