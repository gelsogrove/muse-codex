import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSession, logout, type Session } from '../../api/access';
import styles from './AdminPage.module.scss';
import { LoginForm } from './LoginForm';
import { UNAVAILABLE_MESSAGE } from './messages';

const NOT_CONFIRMED_MESSAGE = 'Uscita non confermata. Ricarica la pagina e premi di nuovo «Esci».';

// Italian only: the admin area has no translation files.
export function AdminPage() {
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

  async function handleLogout() {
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

  return (
    <main className={styles.page} lang="it">
      <div className={styles.card}>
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
          </>
        )}
      </div>
    </main>
  );
}
