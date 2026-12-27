import { useEffect } from 'react';
import { LanguageProvider, useLanguage } from '../../i18n/LanguageContext';
import { guideFeeOf } from './booking';
import styles from './BookingPage.module.scss';
import { Confirmation } from './Confirmation';
import { ContactStep } from './ContactStep';
import { GroupsStep } from './GroupsStep';
import { LanguageSelector } from './LanguageSelector';
import { ParticipantsStep } from './ParticipantsStep';
import { StepHeader } from './StepHeader';
import shared from './steps.module.scss';
import { useBooking } from './useBooking';
import { visitDetails } from '../../../../backend/src/shared/visitDetails';
import { WhenStep } from './WhenStep';
import { WhoStep } from './WhoStep';

const HEADERS = {
  who: { title: 'who.title' },
  groups: { title: 'who.group' },
  when: { number: 1, name: 'step.when', title: 'booking.title' },
  participants: { number: 2, name: 'step.participants', title: 'participants.title' },
  contact: { number: 3, name: 'step.contact', title: 'contact.title' },
} as const;

const NOTICES = {
  slotTaken: 'slots.taken',
  notEnoughSeats: 'slots.notEnoughSeats',
  guideTaken: 'guide.taken',
  limitsChanged: 'participants.limitsChanged',
  changesNotIncluded: 'confirmation.changesNotIncluded',
} as const;

/** The pages of the visitors: who is coming, a booking in three steps, then its confirmation. */
export function BookingPage() {
  return (
    <LanguageProvider>
      <Booking />
    </LanguageProvider>
  );
}

function Booking() {
  const { language, t } = useLanguage();
  const state = useBooking(language);
  const { step, goTo, when, summary } = state;
  const header = step === 'done' ? null : HEADERS[step];
  const maxGroup = state.tariffList?.groupLimits.max ?? null;

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('page.title');
  }, [language, t]);

  function body() {
    if (step === 'who') {
      return (
        <WhoStep
          who={state.who}
          max={maxGroup}
          onChange={state.setWho}
          onContinue={() => goTo(state.who === 'group' ? 'groups' : 'when')}
        />
      );
    }
    if (step === 'groups') {
      return <GroupsStep max={maxGroup} onBack={() => goTo('who')} />;
    }
    if (step === 'participants') {
      return (
        <ParticipantsStep
          tariffList={state.tariffList}
          failed={state.tariffsFailed}
          participants={state.participants}
          summary={summary}
          guided={when.guide !== null}
          resident={state.who === 'resident'}
          seatsLeft={when.seatsLeft}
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
          details={visitDetails(language, {
            day: when.slot.day,
            start: when.slot.start,
            guideName: when.guide?.name ?? null,
            visitLanguage: when.guide?.language ?? null,
            people: summary.people,
          })}
          summary={summary}
          guided={when.guide !== null}
          sending={state.sending}
          problem={state.problem}
          onChange={state.setContact}
          onPay={() => void state.pay()}
          onBack={() => goTo('participants')}
        />
      );
    }
    if (step === 'done' && state.booking) {
      return <Confirmation booking={state.booking} contacts={state.notice === 'changesNotIncluded'} />;
    }
    return (
      <WhenStep
        when={when}
        guideFee={state.tariffList ? guideFeeOf(state.tariffList.tariffs) : null}
        onBack={() => goTo('who')}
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
        <div className={`${styles.column} ${styles.bar}`}>
          <div className={styles.museum}>
            <p className={styles.brand}>{t('museum.name')}</p>
            <p className={styles.city}>{t('museum.city')}</p>
          </div>
          <LanguageSelector />
        </div>
      </header>
      <main className={`${styles.column} ${styles.main}`}>
        {header && (
          // A new header at every step, and when the times are read at last, so that its title takes the focus.
          <StepHeader
            key={`${step}-${state.recoveries}`}
            step={'number' in header ? { number: header.number, name: t(header.name) } : undefined}
            title={t(header.title)}
            focus={state.moved || state.recoveries > 0}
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
