import { useEffect } from 'react';
import { language, t } from '../../i18n/translate';
import styles from './BookingPage.module.scss';
import { Confirmation } from './Confirmation';
import { ContactStep } from './ContactStep';
import { ParticipantsStep } from './ParticipantsStep';
import { StepHeader } from './StepHeader';
import shared from './steps.module.scss';
import { useBooking } from './useBooking';
import { visitDetails } from './visitDetails';
import { WhenStep } from './WhenStep';

const HEADERS = {
  when: { number: 1, name: 'step.when', title: 'booking.title' },
  participants: { number: 2, name: 'step.participants', title: 'participants.title' },
  contact: { number: 3, name: 'step.contact', title: 'contact.title' },
} as const;

const NOTICES = {
  slotTaken: 'slots.taken',
  limitsChanged: 'participants.limitsChanged',
  changesNotIncluded: 'confirmation.changesNotIncluded',
} as const;

/** The pages of the visitors: a booking in three steps, then its confirmation. */
export function BookingPage() {
  const state = useBooking();
  const { step, goTo, when, summary } = state;
  const header = step === 'done' ? null : HEADERS[step];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('page.title');
  }, []);

  function body() {
    if (step === 'participants') {
      return (
        <ParticipantsStep
          tariffList={state.tariffList}
          failed={state.tariffsFailed}
          participants={state.participants}
          summary={summary}
          checkAtOnce={state.notice === 'limitsChanged'}
          onChange={state.setParticipants}
          onContinue={() => goTo('contact')}
          onBack={() => goTo('when')}
        />
      );
    }
    if (step === 'contact' && when.slot) {
      return (
        <ContactStep
          contact={state.contact}
          details={visitDetails(when.slot.day, when.slot.start, when.visitLanguage, summary.people)}
          summary={summary}
          sending={state.sending}
          problem={state.problem}
          onChange={state.setContact}
          onPay={() => void state.pay()}
          onBack={() => goTo('participants')}
        />
      );
    }
    if (step === 'done' && state.booking) {
      return <Confirmation booking={state.booking} />;
    }
    return (
      <WhenStep
        when={when}
        onContinue={() => {
          void state.readTariffs();
          goTo('participants');
        }}
      />
    );
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.column}>
          <p className={styles.brand}>{t('museum.name')}</p>
          <p className={styles.city}>{t('museum.city')}</p>
        </div>
      </header>
      <main className={`${styles.column} ${styles.main}`}>
        {header && (
          // A new header at every step, so that its title takes the focus.
          <StepHeader
            key={step}
            step={header.number}
            name={t(header.name)}
            title={t(header.title)}
            focus={state.moved}
          />
        )}
        {/* Here through the steps, so that what is said on a step just reached is announced. */}
        <div className={shared.errors} role="alert">
          {state.notice && <p className={shared.alert}>{t(NOTICES[state.notice])}</p>}
        </div>
        {body()}
      </main>
    </>
  );
}
