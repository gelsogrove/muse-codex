import { parseBookingCode } from './bookingCode';

describe('parseBookingCode', () => {
  it.each([
    ['as written on the ticket', '7K3M-9QXT-2BFW', '7K3M-9QXT-2BFW'],
    ['in lower case', '7k3m-9qxt-2bfw', '7K3M-9QXT-2BFW'],
    ['without hyphens', '7K3M9QXT2BFW', '7K3M-9QXT-2BFW'],
    ['with spaces', ' 7k3m 9qxt 2bfw ', '7K3M-9QXT-2BFW'],
    ['with the letter O for zero', 'OoOO-9QXT-2BFW', '0000-9QXT-2BFW'],
    ['with I and L for one', 'IiLl-9QXT-2BFW', '1111-9QXT-2BFW'],
  ])('reads a code %s', (_case, text, code) => {
    expect(parseBookingCode(text)).toBe(code);
  });

  it.each([
    ['nothing', ''],
    ['too short', '7K3M-9QXT-2BF'],
    ['too long', '7K3M-9QXT-2BFWA'],
    ['with a symbol that no code has', '7K3M-9QXT-2BFU'],
    ['with another separator', '7K3M.9QXT.2BFW'],
    ['the address of a page', 'https://example.com/biglietto'],
  ])('reads no code from %s', (_case, text) => {
    expect(parseBookingCode(text)).toBeUndefined();
  });
});
