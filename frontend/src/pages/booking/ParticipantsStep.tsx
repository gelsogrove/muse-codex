import { useId, useState } from 'react';
import type { TariffList, TariffPrice } from '../../api/tariffs';
import { useLanguage } from '../../i18n/LanguageContext';
import { plural, type Language } from '../../../../backend/src/shared/translate';
import { guideFeeOf, type Participants, type PriceSummary as Amounts } from './booking';
import styles from './ParticipantsStep.module.scss';
import { PriceSummary } from './PriceSummary';
import shared from './steps.module.scss';
import { TariffRow } from './TariffRow';
import { money } from '../../../../backend/src/shared/visitText';

interface ParticipantsStepProps {
  tariffList: TariffList | null;
  failed: boolean;
  participants: Participants;
  summary: Amounts;
  /** With a guide: the minimum of a group applies, and everyone over 7 pays it. */
  guided: boolean;
  /** A resident of the town: the reduced rate comes first. */
  resident: boolean;
  /** Seats of the chosen time, known only when fewer than the largest group. */
  seatsLeft?: number;
  /** The limits have just changed: a group outside them is said at once. */
  checkAtOnce: boolean;
  onChange: (participants: Participants) => void;
  onContinue: () => void;
  onBack: () => void;
}

type Translate = ReturnType<typeof useLanguage>['t'];

function hint(t: Translate, language: Language, { tariff, ticketPrice }: TariffPrice, guided: boolean): string {
  const price = money(language, ticketPrice);
  if (tariff === 'childUnder7') {
    return t('tariff.free');
  }
  if (tariff === 'disability') {
    return t(guided ? 'tariff.disabilityPrice' : 'tariff.free');
  }
  return t(tariff === 'youth' ? 'tariff.youthPrice' : 'tariff.perPerson', { price });
}

export function ParticipantsStep({
  tariffList,
  failed,
  participants,
  summary,
  guided,
  resident,
  seatsLeft,
  checkAtOnce,
  onChange,
  onContinue,
  onBack,
}: ParticipantsStepProps) {
  const { language, t } = useLanguage();
  const [pressed, setPressed] = useState(checkAtOnce);
  const { groupLimits } = tariffList ?? { groupLimits: { min: 0, max: 0 } };
  const { max } = groupLimits;
  // The minimum is for who takes a guide: without one, one person is enough.
  const min = guided ? groupLimits.min : 1;
  const limits = { min: String(min), max: String(max) };
  const allowed = summary.people >= min && summary.people <= max;
  // Above the maximum of a group, that is what is said.
  const noSeats = seatsLeft !== undefined && summary.people > seatsLeft && summary.people <= max;
  // Too many is said at once, too few only when the visitor wants to go on.
  const wrong = tariffList !== null && !noSeats && !allowed && (pressed || summary.people > max);
  // One of full and reduced is behind a button: each person has a rate, and a resident can bring a friend.
  const other = resident ? 'full' : 'reduced';
  // Open from the start with people in it, so that it stays while its number is typed again.
  const [opened, setOpened] = useState(() => (participants[other] ?? 0) > 0);
  const otherId = useId();
  const tariffs = tariffList?.tariffs ?? [];
  const first = resident ? 'reduced' : 'full';
  const shown = tariffs
    .filter(({ tariff }) => tariff !== other)
    .sort((a, b) => Number(b.tariff === first) - Number(a.tariff === first));
  // With people it is never out of sight, since they are in the total: the button cannot close it then.
  const kept = (participants[other] ?? 0) > 0;
  const expanded = opened || kept;
  const behind = tariffs.filter(({ tariff }) => tariff === other && expanded);

  function row(price: TariffPrice) {
    const name = t(resident && price.tariff === 'reduced' ? 'tariff.residents' : `tariff.${price.tariff}`);
    return (
      <TariffRow
        key={price.tariff}
        label={name}
        hint={hint(t, language, price, guided)}
        // A resident has just said so: who else has it is for the others.
        note={price.tariff === 'reduced' && !resident ? t('tariff.reducedWho') : undefined}
        count={participants[price.tariff] ?? 0}
        addLabel={t('participants.add', { tariff: name })}
        removeLabel={t('participants.remove', { tariff: name })}
        onChange={(count) => {
          if (price.tariff === other) {
            setOpened(true);
          }
          onChange({ ...participants, [price.tariff]: count });
        }}
      />
    );
  }

  return (
    <div className={shared.step}>
      <p className={shared.status} role="status">
        {!tariffList && !failed && t('price.loading')}
      </p>
      <div className={shared.errors} role="alert">
        {!tariffList && failed && <p className={shared.alert}>{t('booking.unavailable')}</p>}
      </div>
      {tariffList && (
        <>
          <p className={shared.text}>
            {guided
              ? t('participants.prices', { price: money(language, guideFeeOf(tariffList.tariffs)) })
              : t('participants.ticketPrices')}
          </p>
          <p className={shared.text}>{t('participants.limits', limits)}</p>
          <ul className={styles.tariffs}>{shown.map(row)}</ul>
          <button
            className={shared.secondary}
            type="button"
            aria-expanded={expanded}
            aria-disabled={kept}
            aria-controls={otherId}
            onClick={() => !kept && setOpened(!opened)}
          >
            {t('participants.otherTariffs')}
          </button>
          <ul className={styles.tariffs} id={otherId}>
            {behind.map(row)}
          </ul>
          <PriceSummary summary={summary} guided={guided} />
        </>
      )}
      <div className={shared.actions}>
        <div className={shared.errors} role="alert">
          {noSeats && (
            <p className={shared.alert}>
              {`${plural(language, seatsLeft, 'slots.seatsLeft.one', 'slots.seatsLeft.other')}. ${t('participants.notEnoughSeats')}`}
            </p>
          )}
          {wrong && (
            <p className={shared.alert}>
              {t('participants.outOfLimits', { ...limits, count: String(summary.people) })}
              {summary.people > max && ` ${t('participants.larger')}`}
            </p>
          )}
        </div>
        {tariffList && (
          <button
            className={shared.primary}
            type="button"
            onClick={() => (allowed && !noSeats ? onContinue() : setPressed(true))}
          >
            {t('actions.continue')}
          </button>
        )}
        <button className={shared.back} type="button" onClick={onBack}>
          {t('actions.back')}
        </button>
      </div>
    </div>
  );
}
