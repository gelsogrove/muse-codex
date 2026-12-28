import type { ReactNode } from 'react';
import styles from './AdminLayout.module.scss';

/** Only the screens that exist. */
const SCREENS = [
  { path: '/admin', name: 'Calendario' },
  { path: '/admin/prenotazioni', name: 'Prenotazioni' },
  { path: '/admin/guide', name: 'Guide' },
  { path: '/admin/prezzi-e-limiti', name: 'Prezzi e limiti' },
  { path: '/admin/statistiche', name: 'Statistiche' },
] as const;

export type ScreenPath = (typeof SCREENS)[number]['path'];

interface AdminLayoutProps {
  current: ScreenPath;
  children: ReactNode;
}

export function AdminLayout({ current, children }: AdminLayoutProps) {
  return (
    <div className={styles.layout}>
      <nav className={styles.menu} aria-label="Menu">
        <span className={styles.museum}>Museo del Codex</span>
        {/* Plain links: every screen has its address, and the browser warns about unsaved changes. */}
        {SCREENS.map(({ path, name }) => (
          <a className={styles.link} key={path} href={path} aria-current={path === current ? 'page' : undefined}>
            {name}
          </a>
        ))}
      </nav>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
