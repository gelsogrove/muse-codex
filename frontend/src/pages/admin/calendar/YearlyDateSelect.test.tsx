import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { YearlyDateSelect } from './YearlyDateSelect';

function open(value: string) {
  const onChange = jest.fn();
  render(<YearlyDateSelect legend="Dal" value={value} onChange={onChange} />);
  const group = within(screen.getByRole('group', { name: 'Dal' }));
  return { onChange, day: group.getByLabelText('Giorno'), month: group.getByLabelText('Mese') };
}

describe('YearlyDateSelect', () => {
  it('shows the day and the month of the date', () => {
    const { day, month } = open('09-08');

    expect(day).toHaveValue('08');
    expect(month).toHaveDisplayValue('settembre');
  });

  it.each([
    ['02-01', 29],
    ['04-01', 30],
    ['', 31],
  ])('offers for "%s" %i days', (value, days) => {
    const { day } = open(value);

    // Plus the empty choice.
    expect(within(day).getAllByRole('option')).toHaveLength(days + 1);
  });

  it('keeps the part already chosen', async () => {
    const { onChange, day } = open('');

    await userEvent.selectOptions(day, '15');

    expect(onChange).toHaveBeenCalledWith('-15');
  });

  it('asks again for a day that the new month does not have', async () => {
    const { onChange, month } = open('01-31');

    await userEvent.selectOptions(month, '04');

    expect(onChange).toHaveBeenCalledWith('04-');
  });

  it('is empty when both parts are removed', async () => {
    const { onChange, month } = open('04-');

    await userEvent.selectOptions(month, '');

    expect(onChange).toHaveBeenCalledWith('');
  });
});
