import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Failure } from '../../../api/http';
import {
  fetchPricesAndLimits,
  savePricesAndLimits,
  type PricesAndLimits,
  type SaveResult,
} from '../../../api/pricesAndLimits';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import { EXPIRED_MESSAGE, UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import table from '../table.module.scss';
import { TARIFF_NAMES } from '../tariffNames';
import { useUnsavedChanges } from '../useUnsavedChanges';
import { FieldRow } from './FieldRow';
import { toConfiguration, toForm, type PriceForm } from './priceForm';
import { CAPACITY_PATTERN, COUNT_PATTERN, PRICE_PATTERN } from './priceText';
import styles from './PricesAndLimitsPage.module.scss';

type SaveError = Exclude<SaveResult, 'ok' | 'expired'>;

const SAVE_MESSAGES: Record<SaveError, string> = {
  'invalid-group-limits':
    'Non è stato salvato niente. Il minimo di partecipanti non può essere più alto del massimo.',
  'invalid-request': 'Non è stato salvato niente: il server ha rifiutato i dati. Controlla i campi.',
  unavailable: `Salvataggio non confermato. ${UNAVAILABLE_MESSAGE}`,
};

const EURO = { symbol: '€', name: 'in euro' };
const PRICE_TITLE = 'Da 0 a 100 euro, con al massimo due decimali';
const COUNT_TITLE = 'Un numero intero da 1 a 100';

const PAID_TARIFFS = ['full', 'reduced', 'youth', 'school'] as const;
const FREE_TARIFFS = ['childUnder7', 'disability'] as const;

/** The "Prezzi e limiti" screen. Everything is saved together by «Salva». */
export function PricesAndLimitsPage() {
  const [saved, setSaved] = useState<PricesAndLimits | null>(null);
  const [values, setValues] = useState<PriceForm | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<SaveError | null>(null);
  // Known at once, unlike the state: a second press must find it already set.
  const working = useRef(false);

  useEffect(() => {
    async function load() {
      const result = await fetchPricesAndLimits();
      if (result.status === 'ok') {
        setSaved(result.data);
        setValues(toForm(result.data));
      } else {
        setFailure(result.status);
      }
    }
    void load();
  }, []);

  // Compared as configurations: «7,00» is the same price as «7». The saved one is rebuilt the same
  // way, because the database gives back the keys in another order.
  const dirty =
    !failure &&
    values !== null &&
    saved !== null &&
    JSON.stringify(toConfiguration(values)) !== JSON.stringify(toConfiguration(toForm(saved)));
  useUnsavedChanges(dirty);

  /** Nothing changes while busy. The fields are not disabled, so the focus stays where it is. */
  function change(field: keyof PriceForm, value: string) {
    if (!working.current) {
      setValues((current) => current && { ...current, [field]: value });
      setConfirmed(false);
    }
  }

  async function save(configuration: PricesAndLimits) {
    working.current = true;
    setBusy(true);
    setConfirmed(false);
    // Removed first, so that the same message is announced again.
    setError(null);
    const result = await savePricesAndLimits(configuration);
    working.current = false;
    setBusy(false);
    if (result === 'ok') {
      setSaved(configuration);
      setValues(toForm(configuration));
      setConfirmed(true);
    } else if (result === 'expired') {
      setFailure('expired');
    } else {
      setError(result);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // The browser has already checked the fields.
    const configuration = values && toConfiguration(values);
    if (configuration && !working.current) {
      void save(configuration);
    }
  }

  const field = (name: keyof PriceForm) => ({
    value: values?.[name] ?? '',
    readOnly: busy,
    onChange: (event: { target: { value: string } }) => change(name, event.target.value),
  });
  const price = (name: keyof PriceForm) => ({
    ...field(name),
    unit: EURO,
    inputMode: 'decimal' as const,
    required: true,
    pattern: PRICE_PATTERN,
    title: PRICE_TITLE,
  });
  const count = (name: keyof PriceForm) => ({
    ...field(name),
    inputMode: 'numeric' as const,
    pattern: COUNT_PATTERN,
    title: COUNT_TITLE,
  });

  return (
    <div className={screen.screen}>
      <div className={screen.header}>
        <h2 className={screen.title}>Prezzi e limiti</h2>
      </div>
      {failure && (
        <p className={shared.alert} role="alert">
          {failure === 'expired' ? EXPIRED_MESSAGE : UNAVAILABLE_MESSAGE}
        </p>
      )}
      {!failure && values && (
        <form className={screen.screen} onSubmit={handleSubmit} aria-busy={busy}>
          <div className={styles.columns}>
            <section className={styles.column} aria-labelledby="prices-title">
              <h3 className={styles.heading} id="prices-title">
                Prezzi
              </h3>
              <div className={`${controls.card} ${table.scroll}`}>
                <table className={`${table.table} ${styles.table}`} aria-labelledby="prices-title">
                  <thead>
                    <tr>
                      <th scope="col">Voce</th>
                      <th scope="col">Prezzo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PAID_TARIFFS.map((tariff) => (
                      <FieldRow key={tariff} label={TARIFF_NAMES[tariff]} {...price(tariff)} />
                    ))}
                    {FREE_TARIFFS.map((tariff) => (
                      <tr key={tariff}>
                        <th scope="row">{TARIFF_NAMES[tariff]}</th>
                        <td>
                          <span className={controls.activePill}>Gratis</span>
                        </td>
                      </tr>
                    ))}
                    <FieldRow label="Guida, a persona (bambini esclusi)" {...price('guideFee')} />
                  </tbody>
                </table>
              </div>
              <p className={styles.note}>
                I nuovi prezzi valgono per le nuove prenotazioni; quelle già fatte non cambiano.
              </p>
            </section>
            <section className={styles.column} aria-labelledby="limits-title">
              <h3 className={styles.heading} id="limits-title">
                Limiti
              </h3>
              <div className={`${controls.card} ${table.scroll}`}>
                <table className={`${table.table} ${styles.table}`} aria-labelledby="limits-title">
                  <thead>
                    <tr>
                      <th scope="col">Impostazione</th>
                      <th scope="col">Valore</th>
                    </tr>
                  </thead>
                  <tbody>
                    <FieldRow label="Partecipanti minimi per gruppo" required {...count('min')} />
                    <FieldRow label="Partecipanti massimi per gruppo" required {...count('max')} />
                    <FieldRow
                      label="Visite contemporanee al massimo"
                      placeholder="nessuno"
                      {...count('visits')}
                      title={`${COUNT_TITLE}, oppure vuoto per nessun limite`}
                    />
                    <FieldRow
                      label="Capienza di uno slot (persone)"
                      required
                      {...count('capacity')}
                      pattern={CAPACITY_PATTERN}
                      title="Un numero intero da 1 a 999"
                    />
                    <tr>
                      <th scope="row">Durata di uno slot</th>
                      <td>60 minuti (fissa)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
          {error && (
            <p className={shared.alert} role="alert">
              {SAVE_MESSAGES[error]}
            </p>
          )}
          <div>
            {/* aria-disabled, not disabled: the focus stays on the button while saving. */}
            <button className={controls.primaryButton} type="submit" aria-disabled={busy}>
              Salva
            </button>
          </div>
        </form>
      )}
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <p className={screen.status} role="status">
        {!failure && !values ? 'Caricamento…' : confirmed && 'Modifiche salvate.'}
      </p>
    </div>
  );
}
