import { useId } from 'react';
import { parseCount } from './booking';
import styles from './TariffRow.module.scss';

interface TariffRowProps {
  label: string;
  hint: string;
  /** A longer explanation, on a line of its own. */
  note?: string;
  count: number;
  addLabel: string;
  removeLabel: string;
  onChange: (count: number) => void;
}

/** How many people of one tariff: typed, or changed one at a time. */
export function TariffRow({ label, hint, note, count, addLabel, removeLabel, onChange }: TariffRowProps) {
  const id = useId();
  // Not `disabled`: the focus must stay on the button that reaches zero.
  const button = (name: string, symbol: string, next: number) => (
    <button
      className={styles.button}
      type="button"
      aria-label={name}
      aria-disabled={next < 0}
      onClick={() => next >= 0 && onChange(parseCount(String(next)))}
    >
      {symbol}
    </button>
  );

  return (
    <li className={styles.row}>
      <div className={styles.text}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
        <span className={styles.hint} id={`${id}-hint`}>
          {hint}
        </span>
      </div>
      <div className={styles.stepper}>
        {button(removeLabel, '−', count - 1)}
        <input
          className={styles.count}
          id={id}
          inputMode="numeric"
          aria-describedby={note ? `${id}-hint ${id}-note` : `${id}-hint`}
          value={count}
          onFocus={(event) => event.target.select()}
          onChange={(event) => onChange(parseCount(event.target.value))}
        />
        {button(addLabel, '+', count + 1)}
      </div>
      {note && (
        <p className={styles.note} id={`${id}-note`}>
          {note}
        </p>
      )}
    </li>
  );
}
