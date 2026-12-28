import { useCallback, useRef, useState } from 'react';
import { checkEntrance, registerEntrance, type Refusal, type Visit } from '../../api/entrance';
import type { Failure } from '../../api/http';
import { UNAVAILABLE_MESSAGE } from '../../components';
import { EXPIRED_MESSAGE } from '../admin/messages';
import { CodeForm } from './CodeForm';
import styles from './EntranceDesk.module.scss';
import { EntranceResult } from './EntranceResult';
import { refusalText } from './entranceText';
import { Scanner } from './Scanner';

// The code is kept in the memory of the page only, as long as its screen needs it.
type View =
  | { name: 'scan' | 'manual' | 'entered' }
  | { name: 'checking'; code: string }
  | { name: 'failed'; code: string; failure: Failure }
  | { name: 'allowed'; code: string; visit: Visit; registering: boolean; unconfirmed: boolean }
  | { name: 'refused'; refusal: Refusal };

/** The entrance desk of the operator: one screen at a time. */
export function EntranceDesk() {
  const [view, setView] = useState<View>({ name: 'scan' });
  // False until the operator does something: opening the page does not move the focus.
  const moved = useRef(false);
  // A second tap arrives before the screen shows that the first is being sent.
  const sending = useRef(false);

  const focusTitle = useCallback((title: HTMLElement | null) => {
    if (moved.current) {
      title?.focus();
    }
  }, []);

  function show(next: View) {
    moved.current = true;
    setView(next);
  }

  const scan = () => show({ name: 'scan' });

  async function check(code: string) {
    show({ name: 'checking', code });
    const result = await checkEntrance(code);
    if (result.status === 'ok') {
      show({ name: 'allowed', code, visit: result.visit, registering: false, unconfirmed: false });
    } else if (result.status === 'refused') {
      show({ name: 'refused', refusal: result.refusal });
    } else {
      show({ name: 'failed', code, failure: result.status });
    }
  }

  async function register(code: string, visit: Visit) {
    if (sending.current) {
      return;
    }
    sending.current = true;
    const allowed = { name: 'allowed', code, visit } as const;
    show({ ...allowed, registering: true, unconfirmed: false });
    const result = await registerEntrance(code);
    sending.current = false;
    if (result.status === 'ok') {
      show({ name: 'entered' });
    } else if (result.status === 'refused') {
      show({ name: 'refused', refusal: result.refusal });
    } else if (result.status === 'expired') {
      show({ name: 'failed', code, failure: result.status });
    } else {
      show({ ...allowed, registering: false, unconfirmed: true });
    }
  }

  switch (view.name) {
    case 'scan':
      return (
        <Scanner onRead={(code) => void check(code)} onManual={() => show({ name: 'manual' })} titleRef={focusTitle} />
      );
    case 'manual':
      return <CodeForm onVerify={(code) => void check(code)} onBack={scan} />;
    case 'checking':
      return (
        <p className={styles.message} role="status" ref={focusTitle} tabIndex={-1}>
          Verifica in corso…
        </p>
      );
    case 'failed':
      return (
        <div className={styles.screen}>
          <p className={styles.alert} role="alert" ref={focusTitle} tabIndex={-1}>
            {view.failure === 'expired' ? EXPIRED_MESSAGE : UNAVAILABLE_MESSAGE}
          </p>
          {view.failure === 'unavailable' && (
            <>
              <button className={styles.primary} type="button" onClick={() => void check(view.code)}>
                Riprova
              </button>
              <button className={styles.secondary} type="button" onClick={scan}>
                Scansiona un altro
              </button>
            </>
          )}
        </div>
      );
    case 'allowed':
      return (
        <EntranceResult
          key={view.name}
          outcome="allowed"
          visit={view.visit}
          registering={view.registering}
          unconfirmed={view.unconfirmed}
          onRegister={() => void register(view.code, view.visit)}
          onCancel={() => {
            if (!sending.current) {
              scan();
            }
          }}
        />
      );
    case 'refused':
      return (
        <EntranceResult key={view.name} outcome="refused" text={refusalText(view.refusal, new Date())} onNext={scan} />
      );
    case 'entered':
      return <EntranceResult key={view.name} outcome="entered" onNext={scan} />;
  }
}
