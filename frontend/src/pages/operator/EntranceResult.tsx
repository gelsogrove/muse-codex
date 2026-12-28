import { useId } from 'react';
import type { Visit } from '../../api/entrance';
import styles from './EntranceDesk.module.scss';
import type { RefusalText } from './entranceText';

type EntranceResultProps =
  | {
      outcome: 'allowed';
      visit: Visit;
      /** The registration is being sent: the buttons wait. */
      registering: boolean;
      /** The last registration got no answer. */
      unconfirmed: boolean;
      onRegister: () => void;
      onCancel: () => void;
    }
  | { outcome: 'refused'; text: RefusalText; onNext: () => void }
  | { outcome: 'entered'; onNext: () => void };

// The same function at every render: the title takes the focus only when it appears.
const focus = (title: HTMLHeadingElement | null) => title?.focus();

const TITLES = { allowed: 'Può entrare', refused: 'Non può entrare', entered: 'Ingresso registrato' };

export function EntranceResult(props: EntranceResultProps) {
  const reason = useId();
  const detail = useId();
  const refused = props.outcome === 'refused' ? props.text : undefined;

  return (
    <section className={styles.screen}>
      <div className={refused ? styles.refused : styles.allowed}>
        <h2
          className={styles.title}
          ref={focus}
          tabIndex={-1}
          aria-describedby={refused && (refused.detail ? `${reason} ${detail}` : reason)}
        >
          {TITLES[props.outcome]}
        </h2>
        {refused && (
          <p className={styles.reason} id={reason}>
            {refused.reason}
          </p>
        )}
        {refused?.detail && (
          <p className={styles.caption} id={detail}>
            {refused.detail}
          </p>
        )}
        {props.outcome === 'allowed' && (
          <dl className={styles.visit}>
            <dt>Referente</dt>
            <dd>{props.visit.contactName}</dd>
            <dt>Persone</dt>
            <dd>{props.visit.participants}</dd>
            <dt>Orario</dt>
            <dd>{props.visit.start}</dd>
            <dt>Guida</dt>
            <dd>
              {props.visit.guide ? `${props.visit.guide.firstName} ${props.visit.guide.lastName}` : 'Senza guida'}
            </dd>
          </dl>
        )}
      </div>
      {props.outcome === 'allowed' ? (
        <>
          {props.unconfirmed && (
            <p className={styles.alert} role="alert">
              Non sappiamo se l&apos;ingresso è stato registrato. Premi di nuovo «Registra ingresso»: se il codice
              risulta già usato a quest&apos;ora, l&apos;ingresso è registrato.
            </p>
          )}
          {/* aria-disabled, not disabled: the focus stays on the button while it waits. */}
          <button
            className={styles.primary}
            type="button"
            aria-disabled={props.registering}
            onClick={props.onRegister}
          >
            Registra ingresso
          </button>
          <button className={styles.secondary} type="button" aria-disabled={props.registering} onClick={props.onCancel}>
            Annulla
          </button>
        </>
      ) : (
        <button className={styles.primary} type="button" onClick={props.onNext}>
          Scansiona un altro
        </button>
      )}
    </section>
  );
}
