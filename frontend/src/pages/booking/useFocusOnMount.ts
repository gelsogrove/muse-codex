import { useEffect, useRef } from 'react';

export function useFocusOnMount<Element extends HTMLElement>(focus: boolean) {
  const element = useRef<Element>(null);
  useEffect(() => {
    if (focus) {
      element.current?.focus();
    }
    // Only when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return element;
}
