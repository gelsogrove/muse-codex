import { renderHook } from '@testing-library/react';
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
