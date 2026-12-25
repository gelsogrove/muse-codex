import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { fetchSession, logout, type Session } from '../../api/access';
import styles from './AdminPage.module.scss';
import { LoginForm } from './LoginForm';
import { UNAVAILABLE_MESSAGE } from './messages';
import { hasUnsavedChanges } from './useUnsavedChanges';

const NOT_CONFIRMED_MESSAGE = 'Uscita non confermata. Ricarica la pagina e premi di nuovo «Esci».';

const LOGOUT_QUESTION = 'Ci sono modifiche non salvate. Uscire e perderle?';

interface AdminPageProps {
  /** The screen of the area, shown only to a logged-in administrator. */
  children?: ReactNode;
}

// Italian only: the admin area has no translation files.
export function AdminPage({ children }: AdminPageProps) {
  const [session, setSession] = useState<Session | { status: 'loading' }>({ status: 'loading' });
  const [leaving, setLeaving] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);

  // False until a login or a logout: opening the page does not move the focus.
  const acted = useRef(false);

  /** Moves the focus to the title of a view that appears, so that screen readers announce it. */
  const focusTitle = useCallback((title: HTMLHeadingElement | null) => {
    if (acted.current) {
      title?.focus();
    }
  }, []);

  const refresh = useCallback(async () => {
    setSession(await fetchSession());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // «Back» can bring back a whole screen from the memory of the browser, after a logout too.
  useEffect(() => {
    function checkAgain(event: PageTransitionEvent) {
      if (event.persisted) {
        // The screen disappears at once, before the server answers. A reload could be cancelled.
        flushSync(() => {
          setSession({ status: 'loading' });
          setLogoutFailed(false);
        });
        void refresh();
      }
    }
    window.addEventListener('pageshow', checkAgain);
    return () => window.removeEventListener('pageshow', checkAgain);
  }, [refresh]);

  async function handleLogout() {
    // Leaving the area does not reload the page: the browser would not ask by itself.
    if (hasUnsavedChanges() && !window.confirm(LOGOUT_QUESTION)) {
      return;
    }
    setLogoutFailed(false);
    setLeaving(true);
    acted.current = true;
    if (await logout()) {
      setSession({ status: 'anonymous' });
    } else {
      // The server may have closed the session anyway: ask it.
      const next = await fetchSession();
      setLogoutFailed(true);
      setSession(next);
    }
    setLeaving(false);
  }

  function handleLoggedIn() {
    setLogoutFailed(false);
    acted.current = true;
    void refresh();
  }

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
            {logoutFailed ? NOT_CONFIRMED_MESSAGE : UNAVAILABLE_MESSAGE}
          </p>
        )}
        {session.status === 'anonymous' && <LoginForm onLoggedIn={handleLoggedIn} titleRef={focusTitle} />}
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
                onClick={() => void handleLogout()}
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
