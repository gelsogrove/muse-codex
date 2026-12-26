import { qrModules } from './qrModules';
import { readQr } from './qrTestReader';

const code = '7K3M-9QXT-2BFW';

describe('qrModules', () => {
  it('draws a QR code that a reader reads back as the code', () => {
    const { size, runs } = qrModules(code);

    expect(readQr(runs.map(([x, y, length]) => [x, y, length, 1]), size)).toBe(code);
  });

  // Version 1 is 21 modules wide, and the standard asks for 4 light ones on each side.
  it('is the smallest version with its margin of 4 modules', () => {
    const { size, runs } = qrModules(code);

    expect(size).toBe(29);
    expect(Math.min(...runs.map(([x]) => x))).toBe(4);
    expect(Math.min(...runs.map(([, y]) => y))).toBe(4);
    expect(Math.max(...runs.map(([x, , length]) => x + length))).toBe(25);
    expect(Math.max(...runs.map(([, y]) => y))).toBe(24);
  });
});
