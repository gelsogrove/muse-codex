import { LoginForm, UNAVAILABLE_MESSAGE } from '../../components';
import { NOT_CONFIRMED_MESSAGE, useSession } from '../useSession';
import { EntranceDesk } from './EntranceDesk';
import styles from './OperatorPage.module.scss';

// Italian only: the operator area has no translation files.
export function OperatorPage() {
  const { session, leaving, logoutFailed, notice, focusTitle, loggedIn, leave } = useSession('operator');

  return (
    <div lang="it">
      <header className={styles.header}>
        <p className={styles.brand}>Museo del Codex · Ingresso</p>
      </header>
      <main className={styles.main}>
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
          <LoginForm
            title="Accesso operatore"
            onLoggedIn={loggedIn}
            titleRef={focusTitle}
            message={notice}
          />
        )}
        {session.status === 'authenticated' && (
          <>
            <h1 className={styles.title} ref={focusTitle} tabIndex={-1}>
              Area dell&apos;operatore
            </h1>
            <p className={styles.text}>{session.username}</p>
            {logoutFailed && (
              <p className={styles.alert} role="alert">
                {NOT_CONFIRMED_MESSAGE}
              </p>
            )}
            <button className={styles.logout} type="button" disabled={leaving} onClick={() => void leave()}>
              Esci
            </button>
            {/* Gone at once on «Esci», with the camera: nothing is checked while leaving. */}
            {!leaving && <EntranceDesk />}
          </>
        )}
      </main>
    </div>
  );
}
