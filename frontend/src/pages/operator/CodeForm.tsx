import { useId, useRef, useState, type FormEvent } from 'react';
import styles from './EntranceDesk.module.scss';

interface CodeFormProps {
  /** Called with the code as it was written: the server reads it. */
  onVerify: (code: string) => void;
  /** Back to the camera. */
  onBack: () => void;
}

export function CodeForm({ onVerify, onBack }: CodeFormProps) {
  const [code, setCode] = useState('');
  const [missing, setMissing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const hint = `${id}-hint`;
  const error = `${id}-error`;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (code.trim() === '') {
      setMissing(true);
      input.current?.focus();
      return;
    }
    onVerify(code);
  }

  return (
    <form className={styles.screen} onSubmit={submit} noValidate>
      <h2 className={styles.title}>Inserisci il codice</h2>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={id}>
          Codice della prenotazione
        </label>
        {/* No name, no suggestions and no corrections: the code is not to be kept by the browser. */}
        <input
          className={styles.input}
          id={id}
          ref={input}
          type="text"
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby={missing ? `${error} ${hint}` : hint}
          aria-invalid={missing}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setMissing(false);
          }}
        />
        {missing && (
          <p className={styles.alert} id={error} role="alert">
            Scrivi il codice.
          </p>
        )}
        <p className={styles.hint} id={hint}>
          È scritto sotto il QR code, per esempio 7K3M-9QXT-2BFW.
        </p>
      </div>
      <button className={styles.primary} type="submit">
        Verifica
      </button>
      <button className={styles.secondary} type="button" onClick={onBack}>
        Torna alla scansione
      </button>
    </form>
  );
}
