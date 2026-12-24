import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { Period } from '../../../api/calendar';
import { PeriodForm } from './PeriodForm';
import { winter } from './testData';

function open(period: Period = winter) {
  const onChange = jest.fn();
  const onDelete = jest.fn();
  const onClose = jest.fn();

  function Harness() {
    const [current, setCurrent] = useState(period);
    return (
      <PeriodForm
        title="Modifica periodo"
        period={current}
        onChange={(next) => {
          onChange(next);
          setCurrent(next);
        }}
        onDelete={onDelete}
        onClose={onClose}
      />
    );
  }

  render(<Harness />);
  return { onChange, onDelete, onClose };
}

const lastChange = (onChange: jest.Mock) => onChange.mock.lastCall![0] as Period;

describe('PeriodForm', () => {
  it('takes the focus on its title', () => {
    open();

    expect(screen.getByRole('heading', { name: 'Modifica periodo' })).toHaveFocus();
  });

  it('changes the name, at most 100 characters', async () => {
    const { onChange } = open();

    await userEvent.type(screen.getByLabelText('Nome'), '!');

    expect(lastChange(onChange).name).toBe('Inverno!');
    expect(screen.getByLabelText('Nome')).toHaveAttribute('maxlength', '100');
  });

  it('changes the dates', async () => {
    const { onChange } = open();

    await userEvent.selectOptions(within(screen.getByRole('group', { name: 'Al' })).getByLabelText('Giorno'), '15');

    expect(lastChange(onChange).endsOn).toBe('06-15');
  });

  it('changes an hour', () => {
    const { onChange } = open();

    fireEvent.change(screen.getByLabelText('Mattina alle'), { target: { value: '12:00' } });

    expect(lastChange(onChange).morning).toEqual({ from: '09:30', to: '12:00' });
  });

  it('adds, changes and removes the starts of the visits', async () => {
    const { onChange } = open();

    await userEvent.click(screen.getByRole('button', { name: '+ Aggiungi inizio' }));
    fireEvent.change(screen.getByLabelText('Inizio 4'), { target: { value: '16:00' } });
    await userEvent.click(screen.getByRole('button', { name: "Togli l'inizio 1" }));

    expect(lastChange(onChange).slotStarts).toEqual(['11:30', '15:00', '16:00']);
    expect(screen.getByRole('button', { name: '+ Aggiungi inizio' })).toHaveFocus();
  });

  it('removes the excluded month together with the closing day', async () => {
    const { onChange } = open({ ...winter, closedWeekdayExceptMonth: 8 });

    await userEvent.selectOptions(screen.getByLabelText('Giorno di chiusura'), 'Nessuno');

    expect(lastChange(onChange)).toMatchObject({ closedWeekday: null, closedWeekdayExceptMonth: null });
    expect(screen.getByLabelText('Tranne nel mese di')).toBeDisabled();
  });

  it('chooses the closing day and the month left out', async () => {
    const { onChange } = open({ ...winter, closedWeekday: null });

    await userEvent.selectOptions(screen.getByLabelText('Giorno di chiusura'), 'domenica');
    await userEvent.selectOptions(screen.getByLabelText('Tranne nel mese di'), 'agosto');

    expect(lastChange(onChange)).toMatchObject({ closedWeekday: 0, closedWeekdayExceptMonth: 8 });
  });

  it('reserves the period to the holidays', async () => {
    const { onChange } = open();

    await userEvent.click(screen.getByLabelText('Solo nei giorni festivi'));

    expect(lastChange(onChange).holidaysOnly).toBe(true);
  });

  it('deletes and closes', async () => {
    const { onDelete, onClose } = open();

    await userEvent.click(screen.getByRole('button', { name: 'Elimina' }));
    await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
