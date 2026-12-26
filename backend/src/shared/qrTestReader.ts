import jsQR from 'jsqr';

/** For the tests only: paints dark rectangles on white, as a screen or a printer would, and reads the QR code. */
export function readQr(rects: [x: number, y: number, width: number, height: number][], side: number): string | null {
  const scale = 4;
  const pixels = Math.ceil(side * scale);
  const image = new Uint8ClampedArray(pixels * pixels * 4).fill(255);
  for (const [x, y, width, height] of rects) {
    for (let row = Math.round(y * scale); row < Math.round((y + height) * scale); row++) {
      for (let column = Math.round(x * scale); column < Math.round((x + width) * scale); column++) {
        image.fill(0, (row * pixels + column) * 4, (row * pixels + column) * 4 + 3);
      }
    }
  }
  return jsQR(image, pixels, pixels)?.data ?? null;
}
