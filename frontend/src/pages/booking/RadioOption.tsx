import { type ReactNode, useId } from 'react';
import styles from './RadioOption.module.scss';

interface RadioOptionProps {
  /** Of the group: one option only is chosen in it. */
  name: string;
  checked: boolean;
  title: string;
  detail: string;
  onChoose: () => void;
  /** At the end of the row, not part of the name. */
  children?: ReactNode;
}

/** A row that is one choice: a title, and what it means below. */
export function RadioOption({ name, checked, title, detail, onChoose, children }: RadioOptionProps) {
  const id = useId();
  return (
    <label className={styles.option}>
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChoose}
        // The two lines are read with a space between them.
        aria-labelledby={`${id}-title ${id}-detail`}
      />
      <span className={styles.text}>
        <span className={styles.title} id={`${id}-title`}>
          {title}
        </span>
        <span className={styles.detail} id={`${id}-detail`}>
          {detail}
        </span>
      </span>
      {children}
    </label>
  );
}
