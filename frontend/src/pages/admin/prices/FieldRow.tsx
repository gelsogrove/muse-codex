import { useId, type InputHTMLAttributes } from 'react';
import controls from '../controls.module.scss';
import styles from './PricesAndLimitsPage.module.scss';

interface FieldRowProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Shown beside the field; `unitName` is what screen readers add to the label. */
  unit?: { symbol: string; name: string };
}

/** A table row: the name of the value, and its field. */
export function FieldRow({ label, unit, ...input }: FieldRowProps) {
  const id = useId();
  return (
    <tr>
      <th scope="row">
        <label htmlFor={id}>
          {label}
          {unit && <span className={styles.hidden}> {unit.name}</span>}
        </label>
      </th>
      <td>
        <input className={`${controls.input} ${styles.number}`} id={id} autoComplete="off" {...input} />
        {unit && (
          <span className={styles.unit} aria-hidden="true">
            {unit.symbol}
          </span>
        )}
      </td>
    </tr>
  );
}
