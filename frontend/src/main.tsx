import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BookingPage } from './pages/booking/BookingPage';
import { HealthPage } from './pages/HealthPage';
import './styles/main.scss';

const AdminPage = lazy(async () => ({ default: (await import('./pages/admin/AdminPage')).AdminPage }));

const AdminLayout = lazy(async () => ({ default: (await import('./pages/admin/AdminLayout')).AdminLayout }));

const CalendarPage = lazy(async () => ({
  default: (await import('./pages/admin/calendar/CalendarPage')).CalendarPage,
}));

const BookingsPage = lazy(async () => ({
  default: (await import('./pages/admin/bookings/BookingsPage')).BookingsPage,
}));

const GuidesPage = lazy(async () => ({
  default: (await import('./pages/admin/guides/GuidesPage')).GuidesPage,
}));

const PricesAndLimitsPage = lazy(async () => ({
  default: (await import('./pages/admin/prices/PricesAndLimitsPage')).PricesAndLimitsPage,
}));

const StatisticsPage = lazy(async () => ({
  default: (await import('./pages/admin/statistics/StatisticsPage')).StatisticsPage,
}));

const OperatorPage = lazy(async () => ({
  default: (await import('./pages/operator/OperatorPage')).OperatorPage,
}));

// A few pages only: no routing library is needed.
const path = window.location.pathname.replace(/\/$/, '');
const adminScreen =
  path === '/admin'
    ? { current: path, Screen: CalendarPage } as const
    : path === '/admin/prenotazioni'
      ? { current: path, Screen: BookingsPage } as const
      : path === '/admin/guide'
        ? { current: path, Screen: GuidesPage } as const
        : path === '/admin/prezzi-e-limiti'
          ? { current: path, Screen: PricesAndLimitsPage } as const
          : path === '/admin/statistiche'
            ? { current: path, Screen: StatisticsPage } as const
            : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {adminScreen ? (
      <Suspense fallback={null}>
        <AdminPage>
          {/* Its own boundary: the area does not disappear while the screen loads. */}
          <Suspense fallback={null}>
            <AdminLayout current={adminScreen.current}>
              <adminScreen.Screen />
            </AdminLayout>
          </Suspense>
        </AdminPage>
      </Suspense>
    ) : path === '/ingresso' ? (
      <Suspense fallback={null}>
        <OperatorPage />
      </Suspense>
    ) : path === '/stato' ? (
      <HealthPage />
    ) : (
      <BookingPage />
    )}
  </StrictMode>,
);
