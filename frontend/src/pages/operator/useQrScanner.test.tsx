import { act, render, screen } from '@testing-library/react';
import jsQR from 'jsqr';
import { fakeCamera, removeCamera } from './cameraTestSetup';
import { useQrScanner } from './useQrScanner';

jest.mock('jsqr', () => ({ __esModule: true, default: jest.fn() }));

const jsQRMock = jest.mocked(jsQR);
const found = (data: string) => ({ data }) as ReturnType<typeof jsQR>;

function Probe({ onRead }: { onRead: (text: string) => void }) {
  const { video, status } = useQrScanner(onRead);
  return (
    <>
      <video ref={video} />
      <p>{status}</p>
    </>
  );
}

/** The time passes, and what was waiting for the camera goes on. */
const after = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  jest.useFakeTimers();
  jsQRMock.mockReset().mockReturnValue(null);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  removeCamera();
});

describe('useQrScanner', () => {
  it('asks for the back camera, without sound', async () => {
    const { getUserMedia } = fakeCamera();

    render(<Probe onRead={jest.fn()} />);
    await after(0);

    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: 'environment' }, audio: false });
    expect(screen.getByText('on')).toBeInTheDocument();
  });

  it('looks at a reduced frame five times a second', async () => {
    fakeCamera();

    render(<Probe onRead={jest.fn()} />);
    await after(1000);

    expect(jsQRMock).toHaveBeenCalledTimes(5);
    expect(jsQRMock).toHaveBeenLastCalledWith(expect.any(Uint8ClampedArray), 640, 360);
  });

  it('gives the first reading only, and turns the camera off', async () => {
    const { stop } = fakeCamera();
    const onRead = jest.fn();
    jsQRMock.mockReturnValue(found('7K3M-9QXT-2BFW'));

    render(<Probe onRead={onRead} />);
    await after(1000);

    expect(onRead.mock.calls).toEqual([['7K3M-9QXT-2BFW']]);
    expect(stop).toHaveBeenCalled();
  });

  it('turns the camera off when it is removed', async () => {
    const { stop } = fakeCamera();
    const { unmount } = render(<Probe onRead={jest.fn()} />);
    await after(0);

    unmount();
    await after(1000);

    expect(stop).toHaveBeenCalled();
    expect(jsQRMock).not.toHaveBeenCalled();
  });

  it('turns off a camera that answers after it was removed', async () => {
    const { stop } = fakeCamera();
    const { unmount } = render(<Probe onRead={jest.fn()} />);

    unmount();
    await after(0);

    expect(stop).toHaveBeenCalled();
  });

  it('is unavailable when the permission is denied', async () => {
    const { getUserMedia } = fakeCamera();
    getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));

    render(<Probe onRead={jest.fn()} />);
    await after(0);

    expect(screen.getByText('unavailable')).toBeInTheDocument();
  });

  it('is unavailable when the system ends the camera', async () => {
    const { track } = fakeCamera();
    render(<Probe onRead={jest.fn()} />);
    await after(0);

    act(() => void track.dispatchEvent(new Event('ended')));
    await after(1000);

    expect(screen.getByText('unavailable')).toBeInTheDocument();
    expect(jsQRMock).not.toHaveBeenCalled();
  });

  it('is unavailable on a page without access to the camera, as without HTTPS', () => {
    render(<Probe onRead={jest.fn()} />);

    expect(screen.getByText('unavailable')).toBeInTheDocument();
  });
});
