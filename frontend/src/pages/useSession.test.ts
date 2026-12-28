import { act, renderHook, waitFor } from '@testing-library/react';
import { fetchSession, logout, type Session } from '../api/access';
import { useSession } from './useSession';

jest.mock('../api/access');

const fetchSessionMock = jest.mocked(fetchSession);
const logoutMock = jest.mocked(logout);

const signedIn = { status: 'authenticated', username: 'luisa' } as const;
const signedOut = { status: 'anonymous' } as const;
const REFUSED = 'Con questo accesso non puoi entrare in questa pagina.';
const MAYBE_OPEN = 'L’accesso potrebbe essere rimasto aperto: apri la tua pagina e premi «Esci».';
const UNAVAILABLE = 'Il servizio non è disponibile. Riprova più tardi.';

/** What each API says, as the server does for a session of one role. */
function answer(admin: Session, operator: Session) {
  fetchSessionMock.mockImplementation(async (area) => (area === 'operator' ? operator : admin));
}

async function open(area: 'admin' | 'operator' = 'operator') {
  const hook = renderHook(() => useSession(area));
  await waitFor(() => expect(hook.result.current.session.status).not.toBe('loading'));
  return hook;
}

beforeEach(() => jest.resetAllMocks());

describe('useSession', () => {
  it('reads the session of its own area', async () => {
    answer(signedOut, signedIn);

    const { result } = await open();

    expect(result.current.session).toEqual(signedIn);
    expect(fetchSessionMock).toHaveBeenCalledWith('operator');
  });

  it.each([
    ['operator', signedIn, signedOut],
    ['admin', signedOut, signedIn],
  ] as const)('closes a session opened on the %s page by the other role', async (area, admin, operator) => {
    answer(signedOut, signedOut);
    logoutMock.mockResolvedValue(true);
    const { result } = await open(area);
    answer(admin, operator);

    await act(async () => result.current.loggedIn());

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(result.current.notice).toBe(REFUSED);
    expect(result.current.session).toEqual(signedOut);
  });

  it('closes, without refusing, when the browser did not keep the session', async () => {
    answer(signedOut, signedOut);
    logoutMock.mockResolvedValue(true);
    const { result } = await open();

    await act(async () => result.current.loggedIn());

    expect(result.current.notice).toBeUndefined();
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('says that the session of the other role may still be open', async () => {
    answer(signedOut, signedOut);
    logoutMock.mockResolvedValue(false);
    const { result } = await open();
    answer(signedIn, signedOut);

    await act(async () => result.current.loggedIn());

    expect(result.current.notice).toBe(`${REFUSED} ${MAYBE_OPEN}`);
  });

  it.each([
    [true, undefined],
    [false, `${UNAVAILABLE} ${MAYBE_OPEN}`],
  ])('closes when its own area is unavailable after a login (closed: %s)', async (closed, notice) => {
    answer(signedOut, signedOut);
    logoutMock.mockResolvedValue(closed);
    const { result } = await open();
    answer(signedOut, { status: 'unavailable' });

    await act(async () => result.current.loggedIn());

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(result.current.session).toEqual({ status: 'unavailable' });
    expect(result.current.notice).toBe(notice);
  });

  it.each([
    [true, undefined],
    [false, `${UNAVAILABLE} ${MAYBE_OPEN}`],
  ])('closes, without refusing, when the other area is unavailable (closed: %s)', async (closed, notice) => {
    answer(signedOut, signedOut);
    logoutMock.mockResolvedValue(closed);
    const { result } = await open();
    answer({ status: 'unavailable' }, signedOut);

    await act(async () => result.current.loggedIn());

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(result.current.notice).toBe(notice);
  });

  it('does not check the other area when the page only opens', async () => {
    answer(signedIn, signedOut);

    const { result } = await open();

    expect(result.current.notice).toBeUndefined();
    expect(fetchSessionMock).toHaveBeenCalledTimes(1);
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it('forgets the refusal after a good login', async () => {
    answer(signedOut, signedOut);
    logoutMock.mockResolvedValue(true);
    const { result } = await open();
    answer(signedIn, signedOut);
    await act(async () => result.current.loggedIn());
    answer(signedOut, signedIn);

    await act(async () => result.current.loggedIn());

    expect(result.current.notice).toBeUndefined();
    expect(result.current.session).toEqual(signedIn);
  });

  it('logs out', async () => {
    answer(signedOut, signedIn);
    logoutMock.mockResolvedValue(true);
    const { result } = await open();

    await act(() => result.current.leave());

    expect(result.current.session).toEqual(signedOut);
    expect(result.current.logoutFailed).toBe(false);
  });

  it('asks the server again when the logout is not confirmed', async () => {
    answer(signedOut, signedIn);
    logoutMock.mockResolvedValue(false);
    const { result } = await open();

    await act(() => result.current.leave());

    expect(result.current.session).toEqual(signedIn);
    expect(result.current.logoutFailed).toBe(true);
    expect(result.current.leaving).toBe(false);
  });

  it('checks again a page brought back from the memory of the browser', async () => {
    answer(signedOut, signedIn);
    const { result } = await open();
    answer(signedOut, signedOut);

    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });

    expect(result.current.session).toEqual(signedOut);
  });
});
