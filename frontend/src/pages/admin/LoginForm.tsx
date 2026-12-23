import { useRef, useState, type FormEvent, type Ref } from 'react';
import { login, type LoginResult } from '../../api/access';
import shared from './AdminPage.module.scss';
import styles from './LoginForm.module.scss';
import { UNAVAILABLE_MESSAGE } from './messages';

type LoginError = Exclude<LoginResult, 'ok'>;

const ERROR_MESSAGES: Record<LoginError, string> = {
  invalid: 'Nome utente o password non corretti.',
  blocked: 'Troppi tentativi. Riprova tra 15 minuti.',
  unavailable: UNAVAILABLE_MESSAGE,
};

// Italian only: the admin area has no translation files.
interface LoginFormProps {
  onLoggedIn: () => void;
  /** Lets the page move the focus to the title. */
  titleRef?: Ref<HTMLHeadingElement>;
}

export function LoginForm({ onLoggedIn, titleRef }: LoginFormProps) {
  const passwordInput = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<LoginError | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // Removed first, so that the same message is announced again.
    setError(null);
    setSending(true);
    const result = await login(username, password);
    // Also after a success: the form stays if the browser does not keep the session.
    setPassword('');
    setSending(false);
    if (result === 'ok') {
      onLoggedIn();
    } else {
      setError(result);
      passwordInput.current?.focus();
    }
  }

  return (
    <>
      <h1 className={shared.title} ref={titleRef} tabIndex={-1}>
        Accesso amministratore
      </h1>
      {error && (
        <p className={shared.alert} role="alert">
          {ERROR_MESSAGES[error]}
        </p>
      )}
      {/* post: without JavaScript the password would still not end up in the address. */}
      <form className={styles.form} method="post" onSubmit={(event) => void handleSubmit(event)}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="username">
            Nome utente
          </label>
          <input
            className={styles.input}
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={100}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="password">
            Password
          </label>
          <input
            className={styles.input}
            id="password"
            ref={passwordInput}
            type="password"
            autoComplete="current-password"
            required
            maxLength={200}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <button className={styles.submit} type="submit" disabled={sending}>
          Entra
        </button>
      </form>
    </>
  );
}
