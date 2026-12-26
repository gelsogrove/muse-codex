import { useId } from 'react';
import controls from '../controls.module.scss';
import styles from './DetailBox.module.scss';

interface DetailBoxProps {
  title: string;
  details: [name: string, value: string][];
}

/** A box of names and values. */
export function DetailBox({ title, details }: DetailBoxProps) {
  const titleId = useId();
  return (
    <section className={controls.card} aria-labelledby={titleId}>
      <h3 className={controls.cardTitle} id={titleId}>
        {title}
      </h3>
      <dl className={styles.details}>
        {details.map(([name, value]) => (
          <div className={styles.detail} key={name}>
            <dt className={styles.name}>{name}</dt>
            <dd className={styles.value}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
