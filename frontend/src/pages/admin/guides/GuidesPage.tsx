import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCalendarSettings } from '../../../api/calendar';
import { fetchGuides, type Guide } from '../../../api/guides';
import type { Failure } from '../../../api/http';
import shared from '../AdminPage.module.scss';
import { EXPIRED_MESSAGE, UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import { GuideForm } from './GuideForm';
import { GuideList } from './GuideList';
import { availabilityStarts } from './guideText';

/** The "Guide" screen: the list, or in its place the card of one guide. */
export function GuidesPage() {
  const [guides, setGuides] = useState<Guide[] | null>(null);
  const [starts, setStarts] = useState<string[] | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  // Null shows the list; a null guide is a new one.
  const [card, setCard] = useState<{ guide: Guide | null } | null>(null);
  const [confirmation, setConfirmation] = useState('');
  // False until a card is closed: opening the screen does not move the focus.
  const returned = useRef(false);

  const focusTitle = useCallback((title: HTMLHeadingElement | null) => {
    if (returned.current) {
      title?.focus();
    }
  }, []);

  useEffect(() => {
    async function load() {
      const [list, calendar] = await Promise.all([fetchGuides(), fetchCalendarSettings()]);
      if (list.status === 'ok' && calendar.status === 'ok') {
        setGuides(list.data);
        setStarts(availabilityStarts(calendar.data.periods));
        return;
      }
      const statuses = [list.status, calendar.status];
      setFailure(statuses.includes('expired') ? 'expired' : 'unavailable');
    }
    void load();
  }, []);

  /** Reads the list again. Undefined when it could not be read. */
  async function readGuides(): Promise<Guide[] | undefined> {
    const result = await fetchGuides();
    if (result.status === 'ok') {
      setGuides(result.data);
      return result.data;
    }
    if (result.status === 'expired') {
      setFailure('expired');
    }
    return undefined;
  }

  async function showList(message: string) {
    // The list is never shown as it was before the card: the server may have changed it.
    if (!(await readGuides())) {
      setFailure((current) => current ?? 'unavailable');
    }
    returned.current = true;
    setCard(null);
    setConfirmation(message);
  }

  function open(guide: Guide | null) {
    setConfirmation('');
    setCard({ guide });
  }

  const loading = !failure && (!guides || !starts);

  return (
    <div className={screen.screen}>
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <p className={screen.status} role="status">
        {loading ? 'Caricamento…' : confirmation}
      </p>
      {failure && (
        <p className={shared.alert} role="alert">
          {failure === 'expired' ? EXPIRED_MESSAGE : UNAVAILABLE_MESSAGE}
        </p>
      )}
      {!failure && guides && starts && !card && (
        <GuideList guides={guides} titleRef={focusTitle} onOpen={open} />
      )}
      {!failure && starts && card && (
        <GuideForm
          guide={card.guide}
          starts={starts}
          onSaved={showList}
          onBack={() => showList('')}
          onExpired={() => setFailure('expired')}
          onReadGuides={readGuides}
        />
      )}
    </div>
  );
}
