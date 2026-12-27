import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthCalendar } from './MonthCalendar';

const days = [
  { day: '2027-07-05', slots: [] },
  { day: '2027-07-06', slots: ['10:00'] },
];

function open(props: Partial<Parameters<typeof MonthCalendar>[0]> = {}) {
  const onStep = jest.fn();
  const onToggle = jest.fn();
  render(<MonthCalendar month="2027-07" days={days} error={null} onStep={onStep} onToggle={onToggle} {...props} />);
  return { onStep, onToggle };
}

const openDay = () => screen.getByRole('button', { name: 'martedì 6 luglio 2027, aperto' });
const closedDay = () => screen.getByRole('button', { name: 'lunedì 5 luglio 2027, chiuso' });

describe('MonthCalendar', () => {
  it('shows the month, with each day open or closed', () => {
    open();

    expect(screen.getByRole('heading', { name: 'Luglio 2027' })).toBeInTheDocument();
    expect(openDay()).toHaveTextContent('6');
    expect(openDay()).toHaveClass('open');
    expect(closedDay()).toHaveClass('closed');
  });

  it('asks to close an open day and to open a closed one, from the keyboard', async () => {
    const { onToggle } = open();

    openDay().focus();
    await userEvent.keyboard('{Enter}');
    closedDay().focus();
    await userEvent.keyboard(' ');

    expect(onToggle.mock.calls).toEqual([
      ['2027-07-06', false],
      ['2027-07-05', true],
    ]);
  });

  it('moves to the previous and to the next month', async () => {
    const { onStep } = open();

    await userEvent.click(screen.getByRole('button', { name: 'Mese precedente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mese successivo' }));

    expect(onStep.mock.calls).toEqual([[-1], [1]]);
  });

  it('says that a booked day cannot be closed', () => {
    open();

    expect(screen.getByText(/Un giorno che ha prenotazioni non si può chiudere\./)).toBeInTheDocument();
  });

  it('says that the month is loading', () => {
    open({ days: null });

    expect(screen.getByRole('status')).toHaveTextContent('Caricamento');
    expect(screen.queryByRole('button', { name: /aperto|chiuso/ })).not.toBeInTheDocument();
  });

  it('announces an error', () => {
    open({ days: null, error: 'Qualcosa non va.' });

    expect(screen.getByRole('alert')).toHaveTextContent('Qualcosa non va.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
