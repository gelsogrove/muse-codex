import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import controls from '../controls.module.scss';
import styles from './ConfirmDialog.module.scss';

interface ConfirmDialogProps {
  question: string;
  /** What the question is about, read with it. It scrolls when it is long. */
  children?: ReactNode;
  /** Read with the question too, but never scrolled out of sight. */
  note?: ReactNode;
  onAnswer: (yes: boolean) => void;
}

/** A question to answer with yes or no before going on. Esc answers no. */
export function ConfirmDialog({ question, children, note, onAnswer }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const questionId = useId();
  const contentId = useId();
  const noteId = useId();
  const description = [children && contentId, note && noteId].filter(Boolean).join(' ');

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
      aria-describedby={description || undefined}
      onCancel={(event) => {
        // The page removes the window, so that it stays in step with its state.
        event.preventDefault();
        onAnswer(false);
      }}
    >
      <p className={styles.question} id={questionId}>
        {question}
      </p>
      {children && (
        // In the tab order, so that the keyboard can scroll it.
        <div className={styles.content} id={contentId} role="group" aria-labelledby={questionId} tabIndex={0}>
          {children}
        </div>
      )}
      {note && (
        <div className={styles.note} id={noteId}>
          {note}
        </div>
      )}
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
