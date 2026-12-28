import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { login } from '../../api/access';
import { LoginForm } from './LoginForm';

jest.mock('../../api/access');

const loginMock = jest.mocked(login);
const onLoggedIn = jest.fn();

function renderForm() {
  render(<LoginForm onLoggedIn={onLoggedIn} />);
  return userEvent.setup();
}

const usernameField = () => screen.getByLabelText('Nome utente');
const passwordField = () => screen.getByLabelText('Password');
const submitButton = () => screen.getByRole('button', { name: 'Entra' });

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(usernameField(), 'mario');
  await user.type(passwordField(), 'fake-password');
}

beforeEach(() => jest.resetAllMocks());

describe('LoginForm', () => {
  it('shows the title, the two labelled fields and the button', () => {
    renderForm();

    expect(screen.getByRole('heading', { name: 'Accesso amministratore' })).toBeInTheDocument();
    expect(usernameField()).toHaveAttribute('autocomplete', 'username');
    expect(passwordField()).toHaveAttribute('autocomplete', 'current-password');
    expect(passwordField()).toHaveAttribute('type', 'password');
    expect(submitButton()).toBeEnabled();
  });

  it('logs in from the keyboard', async () => {
    loginMock.mockResolvedValue('ok');
    const user = renderForm();

    await user.tab();
    await user.keyboard('mario');
    await user.tab();
    await user.keyboard('fake-password{Enter}');

    expect(loginMock).toHaveBeenCalledWith('mario', 'fake-password');
    expect(onLoggedIn).toHaveBeenCalled();
  });

  it('does not send empty fields', async () => {
    const user = renderForm();

    await user.click(submitButton());

    expect(loginMock).not.toHaveBeenCalled();
  });

  it.each([
    ['invalid', 'Nome utente o password non corretti.'],
    ['blocked', 'Troppi tentativi. Riprova tra 15 minuti.'],
    ['unavailable', 'Il servizio non è disponibile. Riprova più tardi.'],
  ] as const)('announces the %s result, empties the password and keeps the name', async (result, message) => {
    loginMock.mockResolvedValue(result);
    const user = renderForm();

    await fillIn(user);
    await user.click(submitButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(passwordField()).toHaveValue('');
    expect(usernameField()).toHaveValue('mario');
    expect(submitButton()).toBeEnabled();
    expect(onLoggedIn).not.toHaveBeenCalled();
  });

  it('moves the focus to the password after an error', async () => {
    loginMock.mockResolvedValue('invalid');
    const user = renderForm();

    await fillIn(user);
    await user.click(submitButton());

    await screen.findByRole('alert');
    expect(passwordField()).toHaveFocus();
  });

  it('removes the error message while sending again', async () => {
    loginMock.mockResolvedValueOnce('invalid').mockReturnValue(new Promise(() => {}));
    const user = renderForm();
    await fillIn(user);
    await user.click(submitButton());
    await screen.findByRole('alert');

    await user.type(passwordField(), 'fake-password{Enter}');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  // Without JavaScript a GET would put the password in the address.
  it('would send the form in the body, never in the address', () => {
    renderForm();

    expect(passwordField().closest('form')).toHaveAttribute('method', 'post');
  });

  it('cannot be sent twice while waiting', async () => {
    loginMock.mockReturnValue(new Promise(() => {}));
    const user = renderForm();

    await fillIn(user);
    await user.click(submitButton());
    await user.type(passwordField(), '{Enter}');

    expect(submitButton()).toBeDisabled();
    expect(loginMock).toHaveBeenCalledTimes(1);
  });
});
