import { useLanguage } from '../../i18n/LanguageContext';
import styles from './Contacts.module.scss';

const PHONES = [
  { text: '+39 0983 525263', link: '+390983525263' },
  { text: '+39 340 4759406', link: '+393404759406' },
];
const EMAIL = 'info@museocodexrossano.it';

interface ContactsProps {
  /** Instead of the usual heading. */
  title?: string;
  /** Why to contact the museum, said before how. */
  note?: string;
}

export function Contacts({ title, note }: ContactsProps) {
  const { t } = useLanguage();
  return (
    <section className={styles.contacts} aria-labelledby="contacts-title">
      <h2 className={styles.title} id="contacts-title">
        {title ?? t('contacts.title')}
      </h2>
      {note && <p className={styles.note}>{note}</p>}
      <dl className={styles.list}>
        <div className={styles.phones}>
          <dt>{t('contacts.phone')}</dt>
          {PHONES.map(({ text, link }) => (
            <dd key={link}>
              <a className={styles.link} href={`tel:${link}`}>
                {text}
              </a>
            </dd>
          ))}
        </div>
        <div>
          <dt>{t('contacts.email')}</dt>
          <dd>
            <a className={styles.link} href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>
          </dd>
        </div>
      </dl>
    </section>
  );
}
