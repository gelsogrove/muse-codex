/**
 * The messages of PostgreSQL can quote the values, personal data and booking code included: only the error code
 * and the constraint go on.
 */
export function savingError(error: unknown): Error {
  const { code, constraint } = error as { code?: string; constraint?: string };
  // No `cause`: it would carry those values along.
  return new Error(`Booking not saved: ${code ?? 'no code'} ${constraint ?? ''}`.trim());
}
