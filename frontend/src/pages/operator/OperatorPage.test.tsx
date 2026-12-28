import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fetchSession, login, logout, type Session } from '../../api/access';
import { OperatorPage } from './OperatorPage';

jest.mock('../../api/access');

const fetchSessionMock = jest.mocked(fetchSession);
const loginMock = jest.mocked(login);
const logoutMock = jest.mocked(logout);

const signedIn = { status: 'authenticated', username: 'luisa' } as const;
const signedOut = { status: 'anonymous' } as const;

/** The operator's API answers in turn; the administrator's one always the same. */
function answer(operator: Session[], admin: Session = signedOut) {
  const queue = [...operator];
  fetchSessionMock.mockImplementation(async (area) => {
    if (area !== 'operator') {
      return admin;
    }
    return queue.length > 1 ? queue.shift()! : queue[0];
  });
}

const formTitle = () => screen.findByRole('heading', { level: 1, name: 'Accesso operatore' });
const areaTitle = () => screen.findByRole('heading', { level: 1, name: 'Area dell\'operatore' });
const queryArea = () => screen.queryByRole('heading', { name: 'Area dell\'operatore' });

/** From the keyboard only. */
async function logIn() {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Nome utente'), 'luisa');
  await user.type(screen.getByLabelText('Password'), 'fake-password{Enter}');
}

beforeEach(() => jest.resetAllMocks());

describe('OperatorPage', () => {
  it('shows the band and that it is loading, in Italian', () => {
    fetchSessionMock.mockReturnValue(new Promise(() => {}));

    render(<OperatorPage />);

    expect(screen.getByRole('banner')).toHaveTextContent('Museo del Codex · Ingresso');
    expect(screen.getByRole('banner').parentElement).toHaveAttribute('lang', 'it');
    expect(screen.getByRole('status')).toHaveTextContent('Caricamento…');
  });

  it('shows the login form without a session', async () => {
    answer([signedOut]);

    render(<OperatorPage />);

    expect(await formTitle()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entra' })).toBeEnabled();
    expect(queryArea()).not.toBeInTheDocument();
  });

  it('shows the area after a login, with the focus on its title', async () => {
    answer([signedOut, signedIn]);
    loginMock.mockResolvedValue('ok');
    render(<OperatorPage />);

    await logIn();

    expect(await areaTitle()).toHaveFocus();
    expect(screen.getByRole('banner')).toHaveTextContent('Museo del Codex · Ingresso');
    expect(screen.getByText('luisa')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Esci' })).toBeEnabled();
  });

  it('opens on the area with a session, after a reload', async () => {
    answer([signedIn]);

    render(<OperatorPage />);

    expect(await areaTitle()).toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  });

  it('returns to the form on logout', async () => {
    answer([signedIn]);
    logoutMock.mockResolvedValue(true);
    render(<OperatorPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Esci' }));

    expect(await formTitle()).toHaveFocus();
  });

  it('says that the logout was not confirmed', async () => {
    answer([signedIn]);
    logoutMock.mockResolvedValue(false);
    render(<OperatorPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Esci' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Uscita non confermata. Ricarica la pagina e premi di nuovo «Esci».',
    );
  });

  it('refuses an administrator: message, session closed, no area', async () => {
    answer([signedOut], { status: 'authenticated', username: 'mario' });
    loginMock.mockResolvedValue('ok');
    logoutMock.mockResolvedValue(true);
    render(<OperatorPage />);

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Con questo accesso non puoi entrare in questa pagina.');
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(queryArea()).not.toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('says that the service is unavailable, without the area or the form', async () => {
    answer([{ status: 'unavailable' }]);

    render(<OperatorPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Il servizio non è disponibile. Riprova più tardi.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(queryArea()).not.toBeInTheDocument();
  });

  it('says that there were too many attempts', async () => {
    answer([signedOut]);
    loginMock.mockResolvedValue('blocked');
    render(<OperatorPage />);

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Troppi tentativi. Riprova tra 15 minuti.');
  });

  it('warns when the session of an administrator may still be open', async () => {
    answer([signedOut], { status: 'authenticated', username: 'mario' });
    loginMock.mockResolvedValue('ok');
    logoutMock.mockResolvedValue(false);
    render(<OperatorPage />);

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Con questo accesso non puoi entrare in questa pagina. L’accesso potrebbe essere rimasto aperto: apri la tua pagina e premi «Esci».',
    );
    expect(queryArea()).not.toBeInTheDocument();
  });

  it('warns when the area does not answer and the session may still be open', async () => {
    answer([signedOut, { status: 'unavailable' }]);
    loginMock.mockResolvedValue('ok');
    logoutMock.mockResolvedValue(false);
    render(<OperatorPage />);

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Il servizio non è disponibile. Riprova più tardi. L’accesso potrebbe essere rimasto aperto: apri la tua pagina e premi «Esci».',
    );
    expect(queryArea()).not.toBeInTheDocument();
  });
});
