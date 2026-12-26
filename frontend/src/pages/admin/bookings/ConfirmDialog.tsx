import { useId, useLayoutEffect, useRef } from 'react';
import controls from '../controls.module.scss';
import styles from './ConfirmDialog.module.scss';

interface ConfirmDialogProps {
  question: string;
  onAnswer: (yes: boolean) => void;
}

/** A question to answer with yes or no before going on. Esc answers no. */
export function ConfirmDialog({ question, onAnswer }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const questionId = useId();

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // On «No»: a key pressed once too often changes nothing.
    no.current!.focus();
    // Closed while still in the page: the browser gives the focus back to where it was.
    return () => element.close();
  }, []);

  return (
    <dialog
      className={styles.dialog}
      ref={dialog}
      aria-labelledby={questionId}
      onCancel={(event) => {
        // The page removes the window, so that it stays in step with its state.
        event.preventDefault();
        onAnswer(false);
      }}
    >
      <p className={styles.question} id={questionId}>
        {question}
      </p>
      <div className={styles.actions}>
        <button className={controls.secondaryButton} type="button" ref={no} onClick={() => onAnswer(false)}>
          No
        </button>
        <button className={controls.primaryButton} type="button" onClick={() => onAnswer(true)}>
          Sì
        </button>
      </div>
    </dialog>
  );
}
