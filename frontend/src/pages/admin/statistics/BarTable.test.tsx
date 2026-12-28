import { render, screen, within } from '@testing-library/react';
import { BarTable } from './BarTable';

const columns = ['Lingua', 'Visite'] as const;

describe('BarTable', () => {
  it('writes the number of every row, next to its name, under named columns', () => {
    render(
      <BarTable
        title="Lingua della visita"
        columns={columns}
        rows={[
          { key: 'it', name: 'Italiano', value: 3 },
          { key: 'en', name: 'Inglese', value: 0 },
        ]}
        emptyMessage="Niente"
      />,
    );

    const table = within(screen.getByRole('table', { name: 'Lingua della visita' }));
    expect(table.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Lingua', 'Visite']);
    expect(table.getByRole('row', { name: 'Italiano 3' })).toBeInTheDocument();
    expect(table.getByRole('row', { name: 'Inglese 0' })).toBeInTheDocument();
    expect(table.getByRole('rowheader', { name: 'Italiano' })).toBeInTheDocument();
    expect(screen.queryByText('Niente')).not.toBeInTheDocument();
  });

  it('draws bars in proportion to the highest number, hidden from screen readers', () => {
    const { container } = render(
      <BarTable
        title="Mesi"
        columns={columns}
        rows={[
          { key: 'a', name: 'A', value: 8 },
          { key: 'b', name: 'B', value: 2 },
          { key: 'c', name: 'C', value: 0 },
        ]}
        emptyMessage="Niente"
      />,
    );

    const bars = [...container.querySelectorAll('svg')];
    expect(bars.map((bar) => bar.getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true']);
    expect(bars.map((bar) => bar.querySelector('rect')?.getAttribute('width'))).toEqual(['100', '25', '0']);
  });

  it('draws empty bars when every number is zero', () => {
    const { container } = render(
      <BarTable title="Mesi" columns={columns} rows={[{ key: 'a', name: 'A', value: 0 }]} emptyMessage="Niente" />,
    );

    expect(container.querySelector('rect')).toHaveAttribute('width', '0');
  });

  it('says so, instead of the table, without rows', () => {
    render(<BarTable title="Visite per guida" columns={columns} rows={[]} emptyMessage="Nessuna visita." />);

    expect(screen.getByRole('heading', { level: 3, name: 'Visite per guida' })).toBeInTheDocument();
    expect(screen.getByText('Nessuna visita.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
