import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { HealthPage } from './pages/HealthPage';
import './styles/main.scss';

const AdminPage = lazy(async () => ({ default: (await import('./pages/admin/AdminPage')).AdminPage }));

// Two pages only: no routing library is needed.
const isAdminArea = /^\/admin\/?$/.test(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdminArea ? (
      <Suspense fallback={null}>
        <AdminPage />
      </Suspense>
    ) : (
      <HealthPage />
    )}
  </StrictMode>,
);
