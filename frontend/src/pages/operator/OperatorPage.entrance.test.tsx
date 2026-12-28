import { act, render, screen } from '@testing-library/react';
import jsQR from 'jsqr';
import { fetchSession, logout } from '../../api/access';
import { checkEntrance } from '../../api/entrance';
import { fakeCamera, removeCamera } from './cameraTestSetup';
import { OperatorPage } from './OperatorPage';

jest.mock('../../api/access');
jest.mock('../../api/entrance');
jest.mock('jsqr', () => ({ __esModule: true, default: jest.fn() }));

const logoutMock = jest.mocked(logout);
const checkMock = jest.mocked(checkEntrance);
const jsQRMock = jest.mocked(jsQR);

const after = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

/** The operator's page with the camera on, and «Esci» pressed: the server has not answered yet. */
async function leaving() {
  const camera = fakeCamera();
  let answer: (confirmed: boolean) => void = () => {};
  logoutMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  render(<OperatorPage />);
  await after(0);
  await act(async () => screen.getByRole('button', { name: 'Esci' }).click());
  return { ...camera, answer: (confirmed: boolean) => act(async () => answer(confirmed)) };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  jest.mocked(fetchSession).mockResolvedValue({ status: 'authenticated', username: 'luisa' });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  removeCamera();
});

describe('OperatorPage, leaving', () => {
  it('turns the camera off at once, and checks nothing', async () => {
    const { stop } = await leaving();
    jsQRMock.mockReturnValue({ data: '7K3M-9QXT-2BFW' } as ReturnType<typeof jsQR>);

    await after(1000);

    expect(stop).toHaveBeenCalled();
    expect(checkMock).not.toHaveBeenCalled();
  });

  it('gives the scan back when the logout is not confirmed and the session is still good', async () => {
    const { answer } = await leaving();

    await answer(false);

    expect(screen.getByRole('heading', { name: 'Scansiona il biglietto' })).toBeInTheDocument();
  });
});
