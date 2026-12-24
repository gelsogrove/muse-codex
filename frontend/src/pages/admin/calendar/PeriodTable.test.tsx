import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PeriodTable } from './PeriodTable';
import { winter } from './testData';

const holidays = { ...winter, name: "Festivi d'inverno", holidaysOnly: true, closedWeekday: null };
const empty = {
  ...winter,
  name: '',
  startsOn: '',
  endsOn: '',
  morning: { from: '', to: '' },
  slotStarts: [],
  closedWeekday: null,
};

describe('PeriodTable', () => {
  it('shows the dates, hours, starts and closing day of each period', () => {
    render(<PeriodTable periods={[winter]} onEdit={jest.fn()} />);

    expect(screen.getByRole('rowheader')).toHaveTextContent('Inverno · 8 set - 30 giu');
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      '9:30 - 12:30',
      '15:00 - 18:00',
      '10:00, 11:30, 15:00',
      'lunedì',
      'Modifica',
    ]);
  });

  it('marks the periods reserved to holidays', () => {
    render(<PeriodTable periods={[winter, holidays]} onEdit={jest.fn()} />);

    expect(screen.getByRole('rowheader', { name: /Festivi/ })).toHaveTextContent('solo festivi');
    expect(screen.getByRole('rowheader', { name: /^Inverno/ })).not.toHaveTextContent('solo festivi');
  });

  it('shows a period with empty values', () => {
    render(<PeriodTable periods={[empty]} onEdit={jest.fn()} />);

    expect(screen.getByRole('rowheader')).toHaveTextContent('Senza nome · - - -');
    expect(screen.getByRole('button', { name: 'Modifica il periodo senza nome' })).toBeInTheDocument();
  });

  it('says that there are no periods', () => {
    render(<PeriodTable periods={[]} onEdit={jest.fn()} />);

    expect(screen.getByText('Nessun periodo.')).toBeInTheDocument();
  });

  it('asks to edit a period from the keyboard', async () => {
    const onEdit = jest.fn();
    render(<PeriodTable periods={[winter, holidays]} onEdit={onEdit} />);
    const button = screen.getByRole('button', { name: "Modifica Festivi d'inverno" });

    button.focus();
    await userEvent.keyboard('{Enter}');

    expect(onEdit).toHaveBeenCalledWith(1, button);
  });
});
