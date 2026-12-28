import type { Ref } from 'react';
import styles from './EntranceDesk.module.scss';
import { useQrScanner } from './useQrScanner';

interface ScannerProps {
  /** Called once, with the content of the first QR code seen. */
  onRead: (text: string) => void;
  /** The operator writes the code instead. */
  onManual: () => void;
  titleRef: Ref<HTMLHeadingElement>;
}

export function Scanner({ onRead, onManual, titleRef }: ScannerProps) {
  const { video, status } = useQrScanner(onRead);

  return (
    <section className={styles.screen}>
      <h2 className={styles.title} ref={titleRef} tabIndex={-1}>
        Scansiona il biglietto
      </h2>
      {status === 'unavailable' ? (
        // Not an alert: the code by hand works all the same.
        <p className={styles.notice} role="status">
          La fotocamera non è disponibile. Controlla il permesso nel browser, oppure inserisci il codice a mano.
        </p>
      ) : (
        <>
          <video className={styles.camera} ref={video} playsInline muted />
          <p className={styles.caption}>Inquadra il QR code del visitatore</p>
        </>
      )}
      <button className={styles.secondary} type="button" onClick={onManual}>
        Inserisci il codice a mano
      </button>
    </section>
  );
}
