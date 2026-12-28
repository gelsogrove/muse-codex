import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';
import { stubModalDialog } from './testDialog';

function show() {
  const onAnswer = jest.fn();
  const view = render(<ConfirmDialog question="Salvare lo stesso?" onAnswer={onAnswer} />);
  return { onAnswer, ...view };
}

beforeEach(stubModalDialog);

describe('ConfirmDialog', () => {
  it('opens as a modal window named by its question, with the focus on «No»', () => {
    show();

    expect(screen.getByRole('dialog', { name: 'Salvare lo stesso?' })).toBeInTheDocument();
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'No' })).toHaveFocus();
  });

  it.each([
    ['Sì', true],
    ['No', false],
  ])('answers with «%s» from the keyboard', async (name, answer) => {
    const { onAnswer } = show();
    screen.getByRole('button', { name }).focus();

    await userEvent.keyboard('{Enter}');

    expect(onAnswer).toHaveBeenCalledWith(answer);
  });

  // The browser fires «cancel» on Esc.
  it('answers no when closed with Esc', () => {
    const { onAnswer } = show();

    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));

    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('is closed when it leaves the page, so that the browser gives the focus back', () => {
    const { unmount } = show();

    unmount();

    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled();
  });
});

describe('ConfirmDialog with content', () => {
  function showList() {
    render(
      <ConfirmDialog question="Disattivare la guida?" onAnswer={jest.fn()}>
        <ul>
          <li>Visita delle 10:00</li>
        </ul>
      </ConfirmDialog>,
    );
  }

  it('shows the content, read with the question, and keeps the focus on «No»', () => {
    showList();

    const dialog = screen.getByRole('dialog', { name: 'Disattivare la guida?' });
    expect(dialog).toHaveAccessibleDescription('Visita delle 10:00');
    expect(screen.getByRole('listitem')).toHaveTextContent('Visita delle 10:00');
    expect(screen.getByRole('button', { name: 'No' })).toHaveFocus();
  });

  it('lets the keyboard reach the content, to scroll it', async () => {
    showList();

    await userEvent.tab({ shift: true });

    expect(screen.getByRole('group', { name: 'Disattivare la guida?' })).toHaveFocus();
  });
});

describe('ConfirmDialog with a note', () => {
  it('keeps the note out of the content that scrolls, and reads both with the question', () => {
    render(
      <ConfirmDialog question="Disattivare la guida?" note={<p>Avvisa il gruppo.</p>} onAnswer={jest.fn()}>
        <p>Visita delle 10:00</p>
      </ConfirmDialog>,
    );

    expect(screen.getByRole('group')).not.toHaveTextContent('Avvisa il gruppo.');
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('Visita delle 10:00 Avvisa il gruppo.');
  });
});
