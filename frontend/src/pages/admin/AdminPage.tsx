import type { ReactNode } from 'react';
import { LoginForm, UNAVAILABLE_MESSAGE } from '../../components';
import { NOT_CONFIRMED_MESSAGE, useSession } from '../useSession';
import styles from './AdminPage.module.scss';

interface AdminPageProps {
  /** The screen of the area, shown only to a logged-in administrator. */
  children?: ReactNode;
}

// Italian only: the admin area has no translation files.
export function AdminPage({ children }: AdminPageProps) {
  const { session, leaving, logoutFailed, notice, focusTitle, loggedIn, leave } = useSession('admin');

  // The login, loading and error views stay in the narrow card.
  const wide = session.status === 'authenticated' && Boolean(children);

  return (
    <main className={wide ? `${styles.page} ${styles.pageWide}` : styles.page} lang="it">
      <div className={wide ? styles.area : styles.card}>
        {session.status === 'loading' && (
          <p className={styles.text} role="status">
            Caricamento…
          </p>
        )}
        {session.status === 'unavailable' && (
          <p className={styles.alert} role="alert">
            {notice ?? (logoutFailed ? NOT_CONFIRMED_MESSAGE : UNAVAILABLE_MESSAGE)}
          </p>
        )}
        {session.status === 'anonymous' && (
          <LoginForm onLoggedIn={loggedIn} titleRef={focusTitle} message={notice} />
        )}
        {session.status === 'authenticated' && (
          <>
            <div className={wide ? styles.header : styles.stack}>
              <h1 className={styles.title} ref={focusTitle} tabIndex={-1}>
                Area amministrativa
              </h1>
              <p className={styles.text}>{session.username}</p>
              {logoutFailed && (
                <p className={styles.alert} role="alert">
                  {NOT_CONFIRMED_MESSAGE}
                </p>
              )}
              <button
                className={styles.secondaryButton}
                type="button"
                disabled={leaving}
                onClick={() => void leave()}
              >
                Esci
              </button>
            </div>
            {children}
          </>
        )}
      </div>
    </main>
  );
}
