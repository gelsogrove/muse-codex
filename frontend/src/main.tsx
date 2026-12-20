import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HealthPage } from './pages/HealthPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HealthPage />
  </StrictMode>,
);
