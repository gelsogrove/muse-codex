import { useId } from 'react';
import controls from '../controls.module.scss';
import table from '../table.module.scss';
import styles from './BarTable.module.scss';

interface BarTableProps {
  title: string;
  /** The names of the two columns: of the items and of their numbers. */
  columns: readonly [string, string];
  rows: { key: string; name: string; value: number }[];
  /** Shown in place of the table when there are no rows. */
  emptyMessage?: string;
}

/** A number for each item, with a bar in proportion to the highest one. */
export function BarTable({ title, columns: [nameColumn, valueColumn], rows, emptyMessage }: BarTableProps) {
  const titleId = useId();
  const highest = Math.max(1, ...rows.map(({ value }) => value));

  return (
    <section className={controls.card} aria-labelledby={titleId}>
      <h3 className={controls.cardTitle} id={titleId}>
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : (
        <div className={table.scroll}>
          <table className={table.table} aria-labelledby={titleId}>
            <thead className={styles.head}>
              <tr>
                <th scope="col">{nameColumn}</th>
                {/* The bar draws the same number: one header for both. */}
                <th scope="col" colSpan={2}>
                  {valueColumn}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ key, name, value }) => (
                <tr key={key}>
                  <th scope="row">{name}</th>
                  <td className={styles.barCell}>
                    <svg className={styles.bar} viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
                      <rect width={(value / highest) * 100} height="1" />
                    </svg>
                  </td>
                  <td className={styles.value}>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
