import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { Failure } from '../../../api/http';
import { fetchStatistics, type Statistics, type StatisticsTariff } from '../../../api/statistics';
import { languageName, money } from '../../../../../backend/src/shared/visitText';
import shared from '../AdminPage.module.scss';
import { monthTitle } from '../calendar/calendarText';
import controls from '../controls.module.scss';
import { LabelledInput } from '../LabelledInput';
import { EXPIRED_MESSAGE, UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import { TARIFF_NAMES } from '../tariffNames';
import { BarTable } from './BarTable';
import styles from './StatisticsPage.module.scss';
import { lastThirtyDays, periodError, periodText, type Period } from './statisticsText';

const tariffName = (tariff: StatisticsTariff) => (tariff === 'free' ? 'Gratis' : TARIFF_NAMES[tariff]);

/** The "Statistiche" screen: the totals of the visits of a period. */
export function StatisticsPage() {
  const [firstPeriod] = useState(() => lastThirtyDays(new Date()));
  // The period of the numbers, kept apart from the one being written in the fields.
  const [period, setPeriod] = useState(firstPeriod);
  const [typed, setTyped] = useState(firstPeriod);
  // Null while the period is being read.
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastRequest = useRef(0);

  const read = useCallback(async ({ from, to }: Period) => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    const result = await fetchStatistics(from, to);
    // A late answer must not replace a newer one.
    if (request !== lastRequest.current) {
      return;
    }
    if (result.status === 'ok') {
      setStatistics(result.data);
    } else {
      setFailure(result.status);
    }
  }, []);

  // The following periods are read by `show`.
  useEffect(() => {
    void read(firstPeriod);
  }, [firstPeriod, read]);

  /** Reads the period, also when it is the one shown: after a failure it is the way to try again. */
  function show(wanted: Period) {
    setTyped(wanted);
    const refusal = periodError(wanted);
    setError(refusal);
    if (!refusal) {
      setPeriod(wanted);
      setStatistics(null);
      setFailure(null);
      void read(wanted);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    show(typed);
  }

  const dateField = (name: keyof Period) => ({
    type: 'date',
    value: typed[name],
    onChange: (event: { target: { value: string } }) => setTyped({ ...typed, [name]: event.target.value }),
  });

  return (
    <div className={screen.screen}>
      <div className={screen.header}>
        <h2 className={screen.title}>Statistiche</h2>
      </div>
      {failure && (
        <p className={shared.alert} role="alert">
          {failure === 'expired' ? EXPIRED_MESSAGE : UNAVAILABLE_MESSAGE}
        </p>
      )}
      {failure !== 'expired' && (
        // The messages of the screen, not those of the browser.
        <form className={controls.row} onSubmit={handleSubmit} noValidate>
          <LabelledInput label="Dal" {...dateField('from')} />
          <LabelledInput label="Al" {...dateField('to')} />
          <button className={controls.primaryButton} type="submit">
            Mostra
          </button>
          <button
            className={controls.secondaryButton}
            type="button"
            onClick={() => show(lastThirtyDays(new Date()))}
          >
            Ultimi 30 giorni
          </button>
        </form>
      )}
      {error && (
        <p className={shared.alert} role="alert">
          {error}
        </p>
      )}
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <p className={screen.status} role="status">
        {!failure &&
          (statistics
            ? statistics.bookings === 0 && 'Nessuna prenotazione in questo periodo.'
            : 'Caricamento delle statistiche…')}
      </p>
      {!failure && statistics && (
        <>
          <p className={styles.period}>{periodText(period)}</p>
          <dl className={styles.figures}>
            {[
              ['Visitatori', statistics.visitors],
              ['Prenotazioni', statistics.bookings],
              ['Incasso simulato', money('it', statistics.revenue)],
            ].map(([name, value]) => (
              <div className={controls.card} key={name}>
                <dt className={controls.label}>{name}</dt>
                <dd className={styles.figure}>{value}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.tables}>
            <BarTable
              title="Visitatori per mese"
              columns={['Mese', 'Visitatori']}
              rows={statistics.months.map(({ month, visitors }) => ({
                key: month,
                name: monthTitle(month),
                value: visitors,
              }))}
            />
            <BarTable
              title="Lingua della visita"
              columns={['Lingua', 'Visite']}
              rows={statistics.languages.map(({ language, visits }) => ({
                key: language,
                name: languageName('it', language),
                value: visits,
              }))}
            />
            <BarTable
              title="Persone per tariffa"
              columns={['Tariffa', 'Persone']}
              rows={statistics.tariffs.map(({ tariff, people }) => ({
                key: tariff,
                name: tariffName(tariff),
                value: people,
              }))}
            />
            <BarTable
              title="Visite per guida"
              columns={['Guida', 'Visite']}
              rows={statistics.guides.map(({ id, firstName, lastName, visits }) => ({
                key: String(id),
                name: `${firstName} ${lastName}`,
                value: visits,
              }))}
              emptyMessage="Nessuna visita con la guida in questo periodo."
            />
          </div>
        </>
      )}
    </div>
  );
}
