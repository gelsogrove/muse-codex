import { renderHook } from '@testing-library/react';
import { createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { hasUnsavedChanges, useUnsavedChanges } from './useUnsavedChanges';

/** True when the page asks the browser to warn before leaving. */
function leavingIsStopped(): boolean {
  return !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
}

const render = (dirty: boolean) =>
  renderHook(({ value }) => useUnsavedChanges(value), { initialProps: { value: dirty } });

describe('useUnsavedChanges', () => {
  it('lets the page be left when there is nothing to save', () => {
    render(false);

    expect(leavingIsStopped()).toBe(false);
  });

  it('warns when there are unsaved changes', () => {
    render(true);

    expect(leavingIsStopped()).toBe(true);
  });

  it('stops warning once the changes are saved', () => {
    const { rerender } = render(true);

    rerender({ value: false });

    expect(leavingIsStopped()).toBe(false);
  });

  it('stops warning when the component disappears', () => {
    const { unmount } = render(true);

    unmount();

    expect(leavingIsStopped()).toBe(false);
  });
});

describe('hasUnsavedChanges', () => {
  it('is false when no screen has anything to save', () => {
    render(false);

    expect(hasUnsavedChanges()).toBe(false);
  });

  it('is true while a screen has unsaved changes', () => {
    render(true);

    expect(hasUnsavedChanges()).toBe(true);
  });
});

describe('useUnsavedChanges without act', () => {
  // As in the browser, where the effects of React can run some time after the page changes.
  const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

  beforeEach(() => (environment.IS_REACT_ACT_ENVIRONMENT = false));
  afterEach(() => (environment.IS_REACT_ACT_ENVIRONMENT = true));

  /** Whether leaving is stopped at the very moment the page shows the text. */
  const stoppedWhenShown = (container: HTMLElement, text: string) =>
    new Promise<boolean>((resolve) => {
      new MutationObserver(() => container.textContent === text && resolve(leavingIsStopped())).observe(container, {
        subtree: true,
        characterData: true,
        childList: true,
      });
    });

  it('stops warning in the same moment the page says that the changes are saved', async () => {
    let save!: () => void;
    function Screen() {
      const [saved, setSaved] = useState(false);
      useUnsavedChanges(!saved);
      save = () => setSaved(true);
      return saved ? 'saved' : 'changed';
    }
    const container = document.createElement('div');
    const root = createRoot(container);

    const whenChanged = stoppedWhenShown(container, 'changed');
    root.render(createElement(Screen));
    expect(await whenChanged).toBe(true);
    const whenSaved = stoppedWhenShown(container, 'saved');
    save();
    expect(await whenSaved).toBe(false);

    root.unmount();
  });
});
