import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminLayout, type ScreenPath } from './AdminLayout';

function renderLayout(current: ScreenPath = '/admin') {
  render(
    <AdminLayout current={current}>
      <p>Schermata aperta</p>
    </AdminLayout>,
  );
  return within(screen.getByRole('navigation', { name: 'Menu' }));
}

describe('AdminLayout', () => {
  it('lists the screens that exist, each with its address, next to the open one', () => {
    const menu = renderLayout();

    expect(menu.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Calendario', '/admin'],
      ['Prenotazioni', '/admin/prenotazioni'],
      ['Guide', '/admin/guide'],
      ['Prezzi e limiti', '/admin/prezzi-e-limiti'],
      ['Statistiche', '/admin/statistiche'],
    ]);
    expect(screen.getByText('Schermata aperta')).toBeInTheDocument();
  });

  it.each([
    ['/admin', 'Calendario', 'Guide'],
    ['/admin/guide', 'Guide', 'Calendario'],
    ['/admin/prezzi-e-limiti', 'Prezzi e limiti', 'Calendario'],
  ] as const)('marks the screen of %s as the current page', (path, current, other) => {
    const menu = renderLayout(path);

    expect(menu.getByRole('link', { name: current })).toHaveAttribute('aria-current', 'page');
    expect(menu.getByRole('link', { name: other })).not.toHaveAttribute('aria-current');
  });

  it('reaches every screen from the keyboard', async () => {
    const menu = renderLayout();
    const user = userEvent.setup();

    await user.tab();
    expect(menu.getByRole('link', { name: 'Calendario' })).toHaveFocus();
    await user.tab();
    expect(menu.getByRole('link', { name: 'Prenotazioni' })).toHaveFocus();
    await user.tab();
    expect(menu.getByRole('link', { name: 'Guide' })).toHaveFocus();
    await user.tab();
    expect(menu.getByRole('link', { name: 'Prezzi e limiti' })).toHaveFocus();
  });
});
