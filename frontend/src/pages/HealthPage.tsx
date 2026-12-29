import { useEffect, useState } from 'react';
import { fetchHealth, type HealthStatus } from '../api/health';

// Fixed technical texts, in English: the page is for who runs the system, not for visitors.
export function HealthPage() {
  const [status, setStatus] = useState<HealthStatus | 'loading'>('loading');

  useEffect(() => {
    let active = true;
    void fetchHealth().then((result) => {
      if (active) {
        setStatus(result);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      <h1>System status</h1>
      <p role="status">{status}</p>
    </main>
  );
}
