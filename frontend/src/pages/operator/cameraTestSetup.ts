// A simulated camera: jsdom has none, and no video or canvas either.

export function fakeCamera() {
  const stop = jest.fn();
  const track = Object.assign(new EventTarget(), { stop });
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const getUserMedia = jest.fn<Promise<MediaStream>, [MediaStreamConstraints]>().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  jest.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(1280);
  jest.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(720);
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: jest.fn(),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(4),
      width,
      height,
    }),
  } as unknown as CanvasRenderingContext2D);
  return { getUserMedia, stop, track };
}

export function removeCamera() {
  Reflect.deleteProperty(navigator, 'mediaDevices');
}
