import { useState } from 'react';
import type { TariffList, TariffPrice } from '../../api/tariffs';
import { language, t } from '../../i18n/translate';
import type { Participants, PriceSummary as Amounts } from './booking';
import styles from './ParticipantsStep.module.scss';
import { PriceSummary } from './PriceSummary';
import shared from './steps.module.scss';
import { TariffRow } from './TariffRow';
import { money } from './visitText';

interface ParticipantsStepProps {
  tariffList: TariffList | null;
  failed: boolean;
  participants: Participants;
  summary: Amounts;
  /** The limits have just changed: a group outside them is said at once. */
  checkAtOnce: boolean;
  onChange: (participants: Participants) => void;
  onContinue: () => void;
  onBack: () => void;
}

function hint({ tariff, ticketPrice }: TariffPrice): string {
  const price = money(language, ticketPrice);
  if (tariff === 'childUnder7') {
    return t('tariff.free');
  }
  if (tariff === 'disability') {
    return t('tariff.disabilityPrice');
  }
  return t(tariff === 'youth' ? 'tariff.youthPrice' : 'tariff.perPerson', { price });
}

export function ParticipantsStep({
  tariffList,
  failed,
  participants,
  summary,
  checkAtOnce,
  onChange,
  onContinue,
  onBack,
}: ParticipantsStepProps) {
  const [pressed, setPressed] = useState(checkAtOnce);
  const { min, max } = tariffList?.groupLimits ?? { min: 0, max: 0 };
  const limits = { min: String(min), max: String(max) };
  const allowed = summary.people >= min && summary.people <= max;
  // Too many is said at once, too few only when the visitor wants to go on.
  const wrong = tariffList !== null && !allowed && (pressed || summary.people > max);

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
            {t('participants.prices', {
              price: money(language, Math.max(...tariffList.tariffs.map(({ guideFee }) => guideFee))),
            })}
          </p>
          <p className={shared.text}>{t('participants.limits', limits)}</p>
          <ul className={styles.tariffs}>
            {tariffList.tariffs.map((price) => {
              const name = t(`tariff.${price.tariff}`);
              return (
                <TariffRow
                  key={price.tariff}
                  label={name}
                  hint={hint(price)}
                  count={participants[price.tariff] ?? 0}
                  addLabel={t('participants.add', { tariff: name })}
                  removeLabel={t('participants.remove', { tariff: name })}
                  onChange={(count) => onChange({ ...participants, [price.tariff]: count })}
                />
              );
            })}
          </ul>
          <PriceSummary summary={summary} />
        </>
      )}
      <div className={shared.actions}>
        <div className={shared.errors} role="alert">
          {wrong && (
            <p className={shared.alert}>
              {t('participants.outOfLimits', { ...limits, count: String(summary.people) })}
            </p>
          )}
        </div>
        {tariffList && (
          <button
            className={shared.primary}
            type="button"
            onClick={() => (allowed ? onContinue() : setPressed(true))}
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
