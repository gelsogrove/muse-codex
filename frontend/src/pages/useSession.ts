import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { fetchSession, logout, type Area, type Session } from '../api/access';
import { UNAVAILABLE_MESSAGE } from '../components';
import { hasUnsavedChanges } from './admin/useUnsavedChanges';

// Italian only: the staff areas have no translation files.
export const NOT_CONFIRMED_MESSAGE = 'Uscita non confermata. Ricarica la pagina e premi di nuovo «Esci».';
const REFUSED_MESSAGE = 'Con questo accesso non puoi entrare in questa pagina.';
const MAYBE_OPEN_MESSAGE = 'L’accesso potrebbe essere rimasto aperto: apri la tua pagina e premi «Esci».';

const LOGOUT_QUESTION = 'Ci sono modifiche non salvate. Uscire e perderle?';

/** The session of a staff page: loading, login, logout and focus. */
export function useSession(area: Area) {
  const [session, setSession] = useState<Session | { status: 'loading' }>({ status: 'loading' });
  const [leaving, setLeaving] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);
  // What went wrong with the last login, when the form alone cannot tell.
  const [notice, setNotice] = useState<string>();

  // False until a login or a logout: opening the page does not move the focus.
  const acted = useRef(false);

  /** Moves the focus to the title of a view that appears, so that screen readers announce it. */
  const focusTitle = useCallback((title: HTMLHeadingElement | null) => {
    if (acted.current) {
      title?.focus();
    }
  }, []);

  const refresh = useCallback(async () => {
    setSession(await fetchSession(area));
  }, [area]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // «Back» can bring back a whole screen from the memory of the browser, after a logout too.
  useEffect(() => {
    function checkAgain(event: PageTransitionEvent) {
      if (event.persisted) {
        // The screen disappears at once, before the server answers. A reload could be cancelled.
        flushSync(() => {
          setSession({ status: 'loading' });
          setLogoutFailed(false);
          setNotice(undefined);
        });
        void refresh();
      }
    }
    window.addEventListener('pageshow', checkAgain);
    return () => window.removeEventListener('pageshow', checkAgain);
  }, [refresh]);

  async function leave() {
    // Leaving the area does not reload the page: the browser would not ask by itself.
    if (hasUnsavedChanges() && !window.confirm(LOGOUT_QUESTION)) {
      return;
    }
    setLogoutFailed(false);
    setLeaving(true);
    acted.current = true;
    if (await logout()) {
      setSession({ status: 'anonymous' });
    } else {
      // The server may have closed the session anyway: ask it.
      const next = await fetchSession(area);
      setLogoutFailed(true);
      setSession(next);
    }
    setLeaving(false);
  }

  async function loggedIn() {
    setLogoutFailed(false);
    setNotice(undefined);
    acted.current = true;
    const next = await fetchSession(area);
    if (next.status !== 'authenticated') {
      // A good login that does not open this area must not leave a session behind. When the area says
      // there is none, it may belong to the other role: only the other area can tell, before the logout.
      const wrongRole =
        next.status === 'anonymous' &&
        (await fetchSession(area === 'admin' ? 'operator' : 'admin')).status === 'authenticated';
      const closed = await logout();
      const reason = wrongRole ? REFUSED_MESSAGE : closed ? undefined : UNAVAILABLE_MESSAGE;
      setNotice(closed ? reason : `${reason} ${MAYBE_OPEN_MESSAGE}`);
    }
    setSession(next);
  }

  return { session, leaving, logoutFailed, notice, focusTitle, leave, loggedIn };
}
