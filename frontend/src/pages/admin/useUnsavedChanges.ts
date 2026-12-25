import { useLayoutEffect } from 'react';

function warn(event: BeforeUnloadEvent) {
  event.preventDefault();
  // Older browsers ignore preventDefault and need this.
  event.returnValue = true;
}

/** Makes the browser ask before leaving the page while there is something to save. */
export function useUnsavedChanges(dirty: boolean): void {
  // Not useEffect, which runs a moment after the page changes: the warning and the page would disagree.
  useLayoutEffect(() => {
    if (!dirty) {
      return;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
}

/** Asks the screen, whatever it is, the same question the browser asks before leaving. */
export function hasUnsavedChanges(): boolean {
  return !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
}
