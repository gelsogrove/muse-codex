import styles from './DetailList.module.scss';

/** Names and values, one pair on each line. */
export function DetailList({ details }: { details: [name: string, value: string][] }) {
  return (
    <dl className={styles.list}>
      {details.map(([name, value]) => (
        <div className={styles.line} key={name}>
          <dt className={styles.name}>{name}</dt>
          <dd className={styles.value}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
