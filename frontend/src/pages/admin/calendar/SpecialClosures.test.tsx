import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SpecialClosures } from './SpecialClosures';

function open(closures: string[]) {
  const onChange = jest.fn();
  render(<SpecialClosures closures={closures} onChange={onChange} />);
  return onChange;
}

const addButton = () => screen.getByRole('button', { name: '+ Aggiungi data' });

async function choose(day: string, month: string) {
  await userEvent.click(addButton());
  await userEvent.selectOptions(screen.getByLabelText('Giorno'), day);
  await userEvent.selectOptions(screen.getByLabelText('Mese'), month);
  await userEvent.click(screen.getByRole('button', { name: 'Aggiungi' }));
}

describe('SpecialClosures', () => {
  it('lists the closures along the year', () => {
    open(['12-25', 'easter', '01-01']);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '1 gennaiochiuso×',
      'Pasquachiuso×',
      '25 dicembrechiuso×',
    ]);
  });

  it('removes a closure and keeps the focus in the card', async () => {
    const onChange = open(['01-01', 'easter']);

    await userEvent.click(screen.getByRole('button', { name: 'Togli la chiusura: Pasqua' }));

    expect(onChange).toHaveBeenCalledWith(['01-01']);
    expect(addButton()).toHaveFocus();
  });

  it('adds a date', async () => {
    const onChange = open(['01-01']);

    await choose('1', 'maggio');

    expect(onChange).toHaveBeenCalledWith(['01-01', '05-01']);
    expect(screen.queryByLabelText('Giorno')).not.toBeInTheDocument();
    expect(addButton()).toHaveFocus();
  });

  it('does not add twice the same date', async () => {
    const onChange = open(['01-01']);

    await choose('1', 'gennaio');

    expect(screen.getByRole('alert')).toHaveTextContent('già nell’elenco');
    expect(screen.getByRole('group', { name: 'Nuova chiusura' })).toHaveAccessibleDescription(/già/);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('asks for both the day and the month', async () => {
    const onChange = open([]);

    await userEvent.click(addButton());
    await userEvent.click(screen.getByRole('button', { name: 'Aggiungi' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Scegli il giorno e il mese.');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('offers Easter only when it is missing', async () => {
    const onChange = open(['01-01']);

    await userEvent.click(addButton());
    await userEvent.click(screen.getByRole('button', { name: 'Aggiungi Pasqua' }));

    expect(onChange).toHaveBeenCalledWith(['01-01', 'easter']);
  });

  it('does not offer Easter when it is already there', async () => {
    open(['easter']);

    await userEvent.click(addButton());

    expect(screen.queryByRole('button', { name: 'Aggiungi Pasqua' })).not.toBeInTheDocument();
  });
});
