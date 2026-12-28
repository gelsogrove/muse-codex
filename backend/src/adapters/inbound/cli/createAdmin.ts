/**
 * Creates an administrator, or replaces the password of an existing one:
 *   node dist/backend/adapters/inbound/cli/createAdmin.js <username>
 */
import { createAdmin } from '../../../application/createAdmin';
import { createUser } from './createUser';

createUser('createAdmin', createAdmin);
