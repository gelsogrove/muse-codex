import { useState, type FormEvent } from 'react';
import type { Contact } from '../../api/bookings';
import { useLanguage } from '../../i18n/LanguageContext';
import type { MessageKey } from '../../../../backend/src/shared/translate';
import { type ContactField, invalidContactFields, withoutHidden, type PriceSummary as Amounts } from './booking';
import styles from './ContactStep.module.scss';
import { Contacts } from './Contacts';
import { DetailList } from './DetailList';
import { PriceSummary } from './PriceSummary';
import shared from './steps.module.scss';
import { TextField } from './TextField';
import type { PaymentProblem } from './useBooking';
import { money } from '../../../../backend/src/shared/visitText';

const PROBLEMS: Record<PaymentProblem, MessageKey> = {
  totalChanged: 'payment.totalChanged',
  cancelled: 'payment.cancelled',
  unknown: 'payment.unknown',
  rejected: 'payment.rejected',
  unavailable: 'booking.unavailable',
};

const FIELDS = [
  { field: 'name', type: 'text', autoComplete: 'name', maxLength: 100 },
  { field: 'email', type: 'email', autoComplete: 'email', maxLength: 254 },
  { field: 'phone', type: 'tel', autoComplete: 'tel', maxLength: 21 },
] as const;

interface ContactStepProps {
  contact: Contact;
  /** The visit, as names and values. */
  details: [string, string][];
  summary: Amounts;
  guided: boolean;
  sending: boolean;
  problem: PaymentProblem | null;
  onChange: (contact: Contact) => void;
  onPay: () => void;
  onBack: () => void;
}

export function ContactStep(props: ContactStepProps) {
  const { contact, details, summary, guided, sending, problem, onChange, onPay, onBack } = props;
  const { language, t } = useLanguage();
  const [pressed, setPressed] = useState(false);
  const invalid: ContactField[] = pressed ? invalidContactFields(contact) : [];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [first] = invalidContactFields(contact);
    if (first) {
      setPressed(true);
      (event.currentTarget.elements.namedItem(first) as HTMLInputElement).focus();
      return;
    }
    onPay();
  }

  return (
    // The messages are those of the page, not of the browser.
    <form className={shared.step} noValidate onSubmit={handleSubmit} aria-busy={sending}>
      {FIELDS.map(({ field, type, autoComplete, maxLength }) => (
        <TextField
          key={field}
          label={t(`contact.${field}`)}
          error={invalid.includes(field) ? t(`contact.${field}Error`) : undefined}
          name={field}
          type={type}
          autoComplete={autoComplete}
          maxLength={maxLength}
          required
          readOnly={sending}
          value={contact[field]}
          onChange={(event) => onChange({ ...contact, [field]: withoutHidden(event.target.value) })}
        />
      ))}
      <section className={styles.summary} aria-labelledby="summary-title">
        <h2 className={styles.title} id="summary-title">
          {t('summary.title')}
        </h2>
        <DetailList details={details} />
        <PriceSummary summary={summary} guided={guided} />
      </section>
      <div className={shared.actions}>
        <p className={shared.status} role="status">
          {sending && t('payment.sending')}
        </p>
        <div className={shared.errors} role="alert">
          {problem && (
            <p className={shared.alert}>{t(PROBLEMS[problem], { total: money(language, summary.totalCents) })}</p>
          )}
        </div>
        {problem === 'cancelled' && <Contacts />}
        {/* aria-disabled, not disabled: the focus stays on the button while sending. */}
        <button className={shared.primary} type="submit" aria-disabled={sending}>
          {t('payment.confirm')}
        </button>
        <p className={shared.note}>{t('payment.simulated')}</p>
        <button className={shared.back} type="button" aria-disabled={sending} onClick={() => !sending && onBack()}>
          {t('actions.back')}
        </button>
      </div>
    </form>
  );
}
