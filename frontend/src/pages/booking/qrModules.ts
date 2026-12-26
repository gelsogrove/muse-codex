import { encode } from 'uqr';

/** The dark modules of a QR code, side by side ones of a row joined: column, row and how many. */
export type QrRun = [x: number, y: number, length: number];

/** 'size' is the side in modules, with the light margin of 4 that the standard asks for. */
export function qrModules(value: string): { size: number; runs: QrRun[] } {
  const { size, data } = encode(value, { ecc: 'Q', border: 4 });
  const runs: QrRun[] = [];
  data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark && !row[x - 1]) {
        const end = row.indexOf(false, x);
        // The margin is light: there is always an end.
        runs.push([x, y, end - x]);
      }
    });
  });
  return { size, runs };
}
