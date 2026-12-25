import type { Ref } from 'react';
import type { Guide } from '../../../api/guides';
import controls from '../controls.module.scss';
import screen from '../screen.module.scss';
import table from '../table.module.scss';
import { GuideState } from './GuideState';
import { orderedLanguages } from './guideText';
import styles from './GuideList.module.scss';

interface GuideListProps {
  guides: Guide[];
  titleRef: Ref<HTMLHeadingElement>;
  /** Null asks for a new guide. */
  onOpen: (guide: Guide | null) => void;
}

export function GuideList({ guides, titleRef, onOpen }: GuideListProps) {
  return (
    <>
      <div className={screen.header}>
        <h2 className={screen.title} ref={titleRef} tabIndex={-1}>
          Guide
        </h2>
        <button className={controls.primaryButton} type="button" onClick={() => onOpen(null)}>
          + Nuova guida
        </button>
      </div>
      <div className={`${controls.card} ${table.scroll}`}>
        {guides.length === 0 ? (
          <p>Nessuna guida.</p>
        ) : (
          <table className={table.table} aria-label="Guide">
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">Telefono</th>
                <th scope="col">Email</th>
                <th scope="col">Lingue</th>
                <th scope="col">Stato</th>
                <th scope="col" aria-label="Azioni" />
              </tr>
            </thead>
            <tbody>
              {guides.map((guide) => (
                <tr key={guide.id}>
                  <th scope="row">
                    <span className={styles.name}>
                      <span className={styles.avatar} aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="8" r="4" />
                          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
                        </svg>
                      </span>
                      {guide.firstName} {guide.lastName}
                    </span>
                  </th>
                  <td>{guide.phone || '-'}</td>
                  <td>{guide.email || '-'}</td>
                  <td>
                    <span className={styles.languages}>
                      {orderedLanguages(guide.languages).map(({ code, name, flag }) => (
                        <span key={code}>
                          <span aria-hidden="true">
                            {flag} {code.toUpperCase()}
                          </span>
                          <span className={styles.hidden}>{name}</span>
                        </span>
                      ))}
                    </span>
                  </td>
                  <td>
                    <GuideState active={guide.active} />
                  </td>
                  <td>
                    <button
                      className={table.edit}
                      type="button"
                      aria-label={`Modifica ${guide.firstName} ${guide.lastName}`}
                      onClick={() => onOpen(guide)}
                    >
                      Modifica
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
