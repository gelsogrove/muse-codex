import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fetchSession, login, logout } from '../../api/access';
import { AdminPage } from './AdminPage';

jest.mock('../../api/access');

const loginMock = jest.mocked(login);
const logoutMock = jest.mocked(logout);

const REFUSED = 'Con questo accesso non puoi entrare in questa pagina.';

async function logInAsOperator(closed = true) {
  jest.mocked(fetchSession).mockImplementation(async (area) =>
    area === 'operator' ? { status: 'authenticated', username: 'luisa' } : { status: 'anonymous' },
  );
  logoutMock.mockResolvedValue(closed);
  render(
    <AdminPage>
      <p>schermata di prova</p>
    </AdminPage>,
  );
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Nome utente'), 'luisa');
  await user.type(screen.getByLabelText('Password'), 'fake-password{Enter}');
  return user;
}

beforeEach(() => jest.resetAllMocks());

describe('AdminPage with a login of the wrong role', () => {
  it('says it, closes the session and shows no area', async () => {
    loginMock.mockResolvedValue('ok');

    await logInAsOperator();

    expect(await screen.findByRole('alert')).toHaveTextContent(REFUSED);
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('heading', { name: 'Area amministrativa' })).not.toBeInTheDocument();
    expect(screen.queryByText('schermata di prova')).not.toBeInTheDocument();
  });

  it('warns when the session may still be open', async () => {
    loginMock.mockResolvedValue('ok');

    await logInAsOperator(false);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      `${REFUSED} L’accesso potrebbe essere rimasto aperto: apri la tua pagina e premi «Esci».`,
    );
    expect(screen.queryByRole('heading', { name: 'Area amministrativa' })).not.toBeInTheDocument();
  });

  it('replaces the message with the result of the next attempt', async () => {
    loginMock.mockResolvedValueOnce('ok').mockResolvedValue('invalid');
    const user = await logInAsOperator();
    await screen.findByRole('alert');

    await user.type(screen.getByLabelText('Password'), 'fake-password{Enter}');

    expect(await screen.findByText('Nome utente o password non corretti.')).toBeInTheDocument();
    expect(screen.queryByText(REFUSED)).not.toBeInTheDocument();
  });

  it('closes the session when the area does not answer, and warns if it may still be open', async () => {
    loginMock.mockResolvedValue('ok');
    jest.mocked(fetchSession).mockResolvedValueOnce({ status: 'anonymous' }).mockResolvedValue({ status: 'unavailable' });
    logoutMock.mockResolvedValue(false);
    render(<AdminPage />);
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Nome utente'), 'mario');
    await user.type(screen.getByLabelText('Password'), 'fake-password{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Il servizio non è disponibile. Riprova più tardi. L’accesso potrebbe essere rimasto aperto: apri la tua pagina e premi «Esci».',
    );
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});
