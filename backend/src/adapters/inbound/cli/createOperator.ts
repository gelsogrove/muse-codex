/**
 * Creates an operator, or replaces the password of an existing one:
 *   node dist/backend/adapters/inbound/cli/createOperator.js <username>
 */
import { createOperator } from '../../../application/createOperator';
import { createUser } from './createUser';

createUser('createOperator', createOperator);
