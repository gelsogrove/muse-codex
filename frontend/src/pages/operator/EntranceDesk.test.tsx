import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import jsQR from 'jsqr';
import { checkEntrance, registerEntrance, type Refusal } from '../../api/entrance';
import { fakeCamera, removeCamera } from './cameraTestSetup';
import { EntranceDesk } from './EntranceDesk';

jest.mock('../../api/entrance');
jest.mock('jsqr', () => ({ __esModule: true, default: jest.fn() }));

const checkMock = jest.mocked(checkEntrance);
const registerMock = jest.mocked(registerEntrance);
const jsQRMock = jest.mocked(jsQR);

const CODE = '7K3M-9QXT-2BFW';
const visit = {
  start: '10:00',
  contactName: 'Anna Verdi',
  participants: 6,
  guide: { firstName: 'Luca', lastName: 'Toscano' },
};
const NO_CAMERA =
  'La fotocamera non è disponibile. Controlla il permesso nel browser, oppure inserisci il codice a mano.';
const NOT_CONFIRMED =
  'Non sappiamo se l\'ingresso è stato registrato. Premi di nuovo «Registra ingresso»: se il codice risulta già usato a quest\'ora, l\'ingresso è registrato.';
const EXPIRED = 'La sessione è scaduta. Ricarica la pagina per accedere di nuovo.';

const title = (name: string) => screen.findByRole('heading', { level: 2, name });
const button = (name: string) => screen.getByRole('button', { name });
const field = () => screen.getByLabelText('Codice della prenotazione');

/** The code written by hand, from the keyboard. */
async function verify(code = CODE) {
  const user = userEvent.setup();
  await user.click(button('Inserisci il codice a mano'));
  await user.type(field(), `${code}{Enter}`);
  return user;
}

async function allowed() {
  checkMock.mockResolvedValue({ status: 'ok', visit });
  render(<EntranceDesk />);
  const user = await verify();
  await title('Può entrare');
  return user;
}

beforeEach(() => jest.resetAllMocks());

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  removeCamera();
});

describe('EntranceDesk, scanning', () => {
  it('opens on the camera, without taking the focus', async () => {
    fakeCamera();

    render(<EntranceDesk />);

    expect(await title('Scansiona il biglietto')).not.toHaveFocus();
    expect(screen.getByText('Inquadra il QR code del visitatore')).toBeInTheDocument();
    expect(button('Inserisci il codice a mano')).toBeEnabled();
    expect(screen.queryByText(NO_CAMERA)).not.toBeInTheDocument();
  });

  it('says that the camera is not available when the permission is denied', async () => {
    const { getUserMedia } = fakeCamera();
    getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));

    render(<EntranceDesk />);

    expect(await screen.findByText(NO_CAMERA)).toHaveAttribute('role', 'status');
    expect(screen.queryByText('Inquadra il QR code del visitatore')).not.toBeInTheDocument();
    expect(button('Inserisci il codice a mano')).toBeEnabled();
  });

  it('checks the code read, with the camera off', async () => {
    jest.useFakeTimers();
    const { stop } = fakeCamera();
    jsQRMock.mockReturnValue({ data: CODE } as ReturnType<typeof jsQR>);
    checkMock.mockResolvedValue({ status: 'ok', visit });

    render(<EntranceDesk />);
    await act(() => jest.advanceTimersByTimeAsync(200));

    expect(checkMock.mock.calls).toEqual([[CODE]]);
    expect(stop).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Può entrare' })).toHaveFocus();
  });

  it('never shows what was read in the QR code', async () => {
    jest.useFakeTimers();
    fakeCamera();
    jsQRMock.mockReturnValue({ data: 'https://example.com/other' } as ReturnType<typeof jsQR>);
    checkMock.mockResolvedValue({ status: 'refused', refusal: { reason: 'unknown-code' } });

    render(<EntranceDesk />);
    await act(() => jest.advanceTimersByTimeAsync(200));

    expect(screen.getByText('Codice non riconosciuto')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('example.com');
  });

  it('turns the camera off for the code by hand and when it is removed', async () => {
    const { stop } = fakeCamera();
    const { unmount } = render(<EntranceDesk />);
    await screen.findByText('Inquadra il QR code del visitatore');
    await act(async () => {});

    await userEvent.click(button('Inserisci il codice a mano'));
    expect(stop).toHaveBeenCalledTimes(1);

    await userEvent.click(button('Torna alla scansione'));
    expect(await title('Scansiona il biglietto')).toHaveFocus();

    unmount();
    expect(stop).toHaveBeenCalledTimes(2);
  });
});

describe('EntranceDesk, the code by hand', () => {
  it('has the field ready, with its help and no suggestions', async () => {
    render(<EntranceDesk />);

    await userEvent.click(button('Inserisci il codice a mano'));

    expect(await title('Inserisci il codice')).toBeInTheDocument();
    expect(field()).toHaveFocus();
    expect(field()).toHaveAccessibleDescription('È scritto sotto il QR code, per esempio 7K3M-9QXT-2BFW.');
    expect(field()).toHaveAttribute('autocomplete', 'off');
    expect(field()).toHaveAttribute('autocorrect', 'off');
    expect(field()).toHaveAttribute('spellcheck', 'false');
  });

  it('asks for the code when the field is empty', async () => {
    render(<EntranceDesk />);
    await userEvent.click(button('Inserisci il codice a mano'));

    await userEvent.click(button('Verifica'));

    expect(screen.getByRole('alert')).toHaveTextContent('Scrivi il codice.');
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(field()).toHaveFocus();
    expect(checkMock).not.toHaveBeenCalled();
  });

  it('says that it is checking', async () => {
    checkMock.mockReturnValue(new Promise(() => {}));
    render(<EntranceDesk />);

    await verify('7k3m 9qxt 2bfw');

    expect(screen.getByRole('status')).toHaveTextContent('Verifica in corso…');
    expect(screen.getByRole('status')).toHaveFocus();
    expect(checkMock).toHaveBeenCalledWith('7k3m 9qxt 2bfw');
  });

  it('goes from the code to the entrance registered, without keeping the code', async () => {
    registerMock.mockResolvedValue({ status: 'ok' });
    const user = await allowed();

    expect(screen.getByRole('heading', { name: 'Può entrare' })).toHaveFocus();
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Referente',
      'Persone',
      'Orario',
      'Guida',
    ]);
    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual([
      'Anna Verdi',
      '6',
      '10:00',
      'Luca Toscano',
    ]);

    await user.click(button('Registra ingresso'));

    expect(await title('Ingresso registrato')).toHaveFocus();
    expect(registerMock.mock.calls).toEqual([[CODE]]);
    expect(localStorage).toHaveLength(0);
    expect(sessionStorage).toHaveLength(0);
    expect(window.location.href).not.toContain(CODE);

    await user.click(button('Scansiona un altro'));

    expect(await title('Scansiona il biglietto')).toHaveFocus();
  });

  it('says that there is no guide', async () => {
    checkMock.mockResolvedValue({ status: 'ok', visit: { ...visit, guide: null } });
    render(<EntranceDesk />);

    await verify();

    expect(await screen.findByText('Senza guida')).toBeInTheDocument();
  });

  it('goes back to the scan with «Annulla», without registering', async () => {
    const user = await allowed();

    await user.click(button('Annulla'));

    expect(await title('Scansiona il biglietto')).toHaveFocus();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('sends one request only for a double tap', async () => {
    registerMock.mockReturnValue(new Promise(() => {}));
    const user = await allowed();

    await user.dblClick(button('Registra ingresso'));
    await user.click(button('Annulla'));

    expect(registerMock).toHaveBeenCalledTimes(1);
    expect(button('Registra ingresso')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('heading', { name: 'Può entrare' })).toBeInTheDocument();
  });
});

const refusals: [Refusal, string[]][] = [
  [{ reason: 'unknown-code' }, ['Codice non riconosciuto']],
  [{ reason: 'cancelled' }, ['Prenotazione cancellata']],
  [{ reason: 'already-entered', day: '2020-01-12', time: '11:28' }, ['Codice già usato il 12 gennaio 2020 alle 11:28']],
  [
    { reason: 'other-day', day: '2027-01-12', start: '10:00' },
    ['Prenotazione di un altro giorno', 'È per martedì 12 gennaio 2027 alle 10:00.'],
  ],
  [
    { reason: 'other-time', day: '2027-01-12', start: '15:00' },
    ['Prenotazione di un altro orario', 'È per oggi alle 15:00.'],
  ],
];

describe('EntranceDesk, refusals', () => {
  it.each(refusals)('refuses the check of %j', async (refusal, texts) => {
    checkMock.mockResolvedValue({ status: 'refused', refusal });
    render(<EntranceDesk />);

    const user = await verify();

    const heading = await title('Non può entrare');
    expect(heading).toHaveFocus();
    expect(heading).toHaveAccessibleDescription(texts.join(' '));
    expect(screen.queryByText('Anna Verdi')).not.toBeInTheDocument();

    await user.click(button('Scansiona un altro'));

    expect(await title('Scansiona il biglietto')).toBeInTheDocument();
  });

  it('refuses a registration made a moment earlier by another phone', async () => {
    registerMock.mockResolvedValue({
      status: 'refused',
      refusal: { reason: 'already-entered', day: '2020-01-12', time: '11:28' },
    });
    const user = await allowed();

    await user.click(button('Registra ingresso'));

    expect(await title('Non può entrare')).toHaveFocus();
    expect(screen.getByText('Codice già usato il 12 gennaio 2020 alle 11:28')).toBeInTheDocument();
  });
});

describe('EntranceDesk, errors', () => {
  it('offers to try the check again', async () => {
    checkMock.mockResolvedValueOnce({ status: 'unavailable' }).mockResolvedValue({ status: 'ok', visit });
    render(<EntranceDesk />);
    const user = await verify();

    expect(await screen.findByRole('alert')).toHaveTextContent('Il servizio non è disponibile. Riprova più tardi.');
    await user.click(button('Riprova'));

    expect(await title('Può entrare')).toBeInTheDocument();
    expect(checkMock.mock.calls).toEqual([[CODE], [CODE]]);
  });

  it.each([
    ['unavailable', 'Il servizio non è disponibile. Riprova più tardi.'],
    ['expired', EXPIRED],
  ] as const)('moves the focus to the message of a check %s', async (status, message) => {
    checkMock.mockResolvedValue({ status });
    render(<EntranceDesk />);

    await verify();

    expect(await screen.findByText(message)).toHaveFocus();
  });

  it('leaves a check that failed for another ticket', async () => {
    checkMock.mockResolvedValue({ status: 'unavailable' });
    render(<EntranceDesk />);
    const user = await verify();

    await user.click(await screen.findByRole('button', { name: 'Scansiona un altro' }));

    expect(await title('Scansiona il biglietto')).toBeInTheDocument();
  });

  it('says that the registration was not confirmed, and lets it be sent again', async () => {
    registerMock.mockResolvedValueOnce({ status: 'unavailable' }).mockResolvedValue({ status: 'ok' });
    const user = await allowed();

    await user.click(button('Registra ingresso'));

    expect(await screen.findByRole('alert')).toHaveTextContent(NOT_CONFIRMED);
    await user.click(button('Registra ingresso'));
    expect(await title('Ingresso registrato')).toBeInTheDocument();
    expect(registerMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['check', () => checkMock.mockResolvedValue({ status: 'expired' })],
    [
      'registration',
      () => {
        checkMock.mockResolvedValue({ status: 'ok', visit });
        registerMock.mockResolvedValue({ status: 'expired' });
      },
    ],
  ])('says that the session is over at the %s', async (step, arrange) => {
    arrange();
    render(<EntranceDesk />);
    const user = await verify();
    const press = { check: async () => {}, registration: () => user.click(button('Registra ingresso')) };

    await press[step as keyof typeof press]();

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
