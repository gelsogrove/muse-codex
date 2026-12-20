export type HealthStatus = 'ok' | 'unavailable';

interface HealthResponse {
  status: HealthStatus;
}

/** After this time an API that does not answer counts as unavailable. */
const TIMEOUT_MS = 5000;

export async function fetchHealth(): Promise<HealthStatus> {
  try {
    const response = await fetch('/api/health', { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      return 'unavailable';
    }
    const body = (await response.json()) as HealthResponse;
    return body.status === 'ok' ? 'ok' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}
