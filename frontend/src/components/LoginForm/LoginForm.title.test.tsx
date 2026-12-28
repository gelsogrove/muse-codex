import { render, screen } from '@testing-library/react';
import { LoginForm } from '..';

jest.mock('../../api/access');

describe('LoginForm with a title', () => {
  it('shows it in place of the administrator one', () => {
    render(<LoginForm title="Accesso operatore" onLoggedIn={jest.fn()} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Accesso operatore' })).toBeInTheDocument();
    expect(screen.queryByText('Accesso amministratore')).not.toBeInTheDocument();
  });
});
