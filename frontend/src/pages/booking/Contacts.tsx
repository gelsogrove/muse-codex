import { t } from '../../i18n/translate';
import styles from './Contacts.module.scss';

const PHONES = [
  { text: '+39 0983 525263', link: '+390983525263' },
  { text: '+39 340 4759406', link: '+393404759406' },
];
const EMAIL = 'info@museocodexrossano.it';

export function Contacts({ title = t('contacts.title') }: { title?: string }) {
  return (
    <section className={styles.contacts} aria-labelledby="contacts-title">
      <h2 className={styles.title} id="contacts-title">
        {title}
      </h2>
      <dl className={styles.list}>
        <dt>{t('contacts.phone')}</dt>
        {PHONES.map(({ text, link }) => (
          <dd key={link}>
            <a className={styles.link} href={`tel:${link}`}>
              {text}
            </a>
          </dd>
        ))}
        <dt>{t('contacts.email')}</dt>
        <dd>
          <a className={styles.link} href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </dd>
      </dl>
    </section>
  );
}
