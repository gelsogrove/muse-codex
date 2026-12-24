import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { HealthPage } from './pages/HealthPage';
import './styles/main.scss';

const AdminPage = lazy(async () => ({ default: (await import('./pages/admin/AdminPage')).AdminPage }));

const CalendarPage = lazy(async () => ({
  default: (await import('./pages/admin/calendar/CalendarPage')).CalendarPage,
}));

// Two pages only: no routing library is needed.
const isAdminArea = /^\/admin\/?$/.test(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdminArea ? (
      <Suspense fallback={null}>
        <AdminPage>
          {/* Its own boundary: the area does not disappear while the screen loads. */}
          <Suspense fallback={null}>
            <CalendarPage />
          </Suspense>
        </AdminPage>
      </Suspense>
    ) : (
      <HealthPage />
    )}
  </StrictMode>,
);
