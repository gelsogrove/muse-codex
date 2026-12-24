import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fetchSession, login, logout } from '../../api/access';
import { AdminPage } from './AdminPage';

jest.mock('../../api/access');

const fetchSessionMock = jest.mocked(fetchSession);
const loginMock = jest.mocked(login);
const logoutMock = jest.mocked(logout);

const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';
const NOT_CONFIRMED = 'Uscita non confermata. Ricarica la pagina e premi di nuovo «Esci».';
const signedIn = { status: 'authenticated', username: 'mario' } as const;
const signedOut = { status: 'anonymous' } as const;

const formTitle = () => screen.findByRole('heading', { name: 'Accesso amministratore' });
const areaTitle = () => screen.findByRole('heading', { name: 'Area amministrativa' });
const queryArea = () => screen.queryByRole('heading', { name: 'Area amministrativa' });

async function pressLogout() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Esci' }));
}

beforeEach(() => jest.resetAllMocks());

describe('AdminPage', () => {
  it('shows that it is loading, in an Italian element', () => {
    fetchSessionMock.mockReturnValue(new Promise(() => {}));

    render(<AdminPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Caricamento');
    expect(screen.getByRole('main')).toHaveAttribute('lang', 'it');
  });

  it('shows the login form without a session', async () => {
    fetchSessionMock.mockResolvedValue(signedOut);

    render(<AdminPage />);

    expect(await formTitle()).toBeInTheDocument();
    expect(queryArea()).not.toBeInTheDocument();
  });

  it('shows the area with the user name and the logout button', async () => {
    fetchSessionMock.mockResolvedValue(signedIn);

    render(<AdminPage />);

    expect(await areaTitle()).toBeInTheDocument();
    expect(screen.getByText('mario')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Esci' })).toBeEnabled();
  });

  it('shows the area after a successful login', async () => {
    fetchSessionMock.mockResolvedValueOnce(signedOut).mockResolvedValue(signedIn);
    loginMock.mockResolvedValue('ok');
    const user = userEvent.setup();
    render(<AdminPage />);

    await user.type(await screen.findByLabelText('Nome utente'), 'mario');
    await user.type(screen.getByLabelText('Password'), 'fake-password{Enter}');

    expect(await areaTitle()).toBeInTheDocument();
  });

  it('leaves a usable form when the browser does not keep the session', async () => {
    fetchSessionMock.mockResolvedValue(signedOut);
    loginMock.mockResolvedValue('ok');
    const user = userEvent.setup();
    render(<AdminPage />);

    await user.type(await screen.findByLabelText('Nome utente'), 'mario');
    await user.type(screen.getByLabelText('Password'), 'fake-password{Enter}');

    expect(await screen.findByRole('button', { name: 'Entra' })).toBeEnabled();
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('says that the service is unavailable, without the area or the form', async () => {
    fetchSessionMock.mockResolvedValue({ status: 'unavailable' });

    render(<AdminPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(UNAVAILABLE);
    expect(queryArea()).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('returns to the form on logout', async () => {
    fetchSessionMock.mockResolvedValue(signedIn);
    logoutMock.mockResolvedValue(true);
    render(<AdminPage />);

    await pressLogout();

    expect(await formTitle()).toBeInTheDocument();
  });

  it('stays in the area with a message when the logout fails and the session is still open', async () => {
    fetchSessionMock.mockResolvedValue(signedIn);
    logoutMock.mockResolvedValue(false);
    render(<AdminPage />);

    await pressLogout();

    expect(await screen.findByRole('alert')).toHaveTextContent(NOT_CONFIRMED);
    expect(screen.getByRole('button', { name: 'Esci' })).toBeEnabled();
  });

  it('returns to the form when the logout fails but the session is gone', async () => {
    fetchSessionMock.mockResolvedValueOnce(signedIn).mockResolvedValue(signedOut);
    logoutMock.mockResolvedValue(false);
    render(<AdminPage />);

    await pressLogout();

    expect(await formTitle()).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides the area when neither the logout nor the session can be checked', async () => {
    fetchSessionMock.mockResolvedValueOnce(signedIn).mockResolvedValue({ status: 'unavailable' });
    logoutMock.mockResolvedValue(false);
    render(<AdminPage />);

    await pressLogout();

    expect(await screen.findByRole('alert')).toHaveTextContent(NOT_CONFIRMED);
    expect(queryArea()).not.toBeInTheDocument();
  });

  it('removes the logout message on the next attempt', async () => {
    fetchSessionMock.mockResolvedValue(signedIn);
    logoutMock.mockResolvedValueOnce(false).mockReturnValue(new Promise(() => {}));
    render(<AdminPage />);
    await pressLogout();
    await screen.findByRole('alert');

    await pressLogout();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['form', signedOut, formTitle],
    ['area', signedIn, areaTitle],
  ])('does not move the focus when the page opens on the %s', async (_view, session, title) => {
    fetchSessionMock.mockResolvedValue(session);

    render(<AdminPage />);

    await title();
    expect(document.body).toHaveFocus();
  });

  it('moves the focus to the area title after a login', async () => {
    fetchSessionMock.mockResolvedValueOnce(signedOut).mockResolvedValue(signedIn);
    loginMock.mockResolvedValue('ok');
    const user = userEvent.setup();
    render(<AdminPage />);

    await user.type(await screen.findByLabelText('Nome utente'), 'mario');
    await user.type(screen.getByLabelText('Password'), 'fake-password{Enter}');

    expect(await areaTitle()).toHaveFocus();
  });

  it('moves the focus to the form title after a logout', async () => {
    fetchSessionMock.mockResolvedValue(signedIn);
    logoutMock.mockResolvedValue(true);
    render(<AdminPage />);

    await pressLogout();

    expect(await formTitle()).toHaveFocus();
  });

  it('cannot log out twice while waiting', async () => {
    fetchSessionMock.mockResolvedValue(signedIn);
    logoutMock.mockReturnValue(new Promise(() => {}));
    render(<AdminPage />);

    await pressLogout();

    expect(screen.getByRole('button', { name: 'Esci' })).toBeDisabled();
  });
});

describe('AdminPage with a screen', () => {
  const screenText = 'schermata di prova';

  it('shows the screen to a logged-in administrator', async () => {
    fetchSessionMock.mockResolvedValue(signedIn);

    render(
      <AdminPage>
        <p>{screenText}</p>
      </AdminPage>,
    );

    expect(await screen.findByText(screenText)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Area amministrativa' })).toBeInTheDocument();
  });

  it.each([signedOut, { status: 'unavailable' } as const])('does not show the screen when the session is %o', async (session) => {
    fetchSessionMock.mockResolvedValue(session);

    render(
      <AdminPage>
        <p>{screenText}</p>
      </AdminPage>,
    );

    await waitForElementToBeRemoved(() => screen.queryByText('Caricamento…'));
    expect(screen.queryByText(screenText)).not.toBeInTheDocument();
  });
});
