/** For the tests only: what is written and drawn in a PDF made by pdf.ts. */
export function readPdf(bytes: Uint8Array) {
  // One character for each byte.
  const source = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  // The bytes of WinAnsiEncoding used by the texts that are not those of Latin-1.
  const winAnsi: Record<string, string> = {
    '\x80': '€',
    '\x8a': 'Š',
    '\x8c': 'Œ',
    '\x8e': 'Ž',
    '\x91': '‘',
    '\x92': '’',
    '\x93': '“',
    '\x94': '”',
    '\x96': '–',
    '\x97': '—',
    '\x9a': 'š',
    '\x9c': 'œ',
    '\x9e': 'ž',
    '\x9f': 'Ÿ',
  };
  const texts = [...source.matchAll(/\(((?:\\.|[^\\()])*)\) Tj/g)].map(([, text]) =>
    text.replace(/\\(.)/g, '$1').replace(/[\x80-\x9f]/g, (byte) => winAnsi[byte] ?? byte),
  );
  const rects = [...source.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) re/g)].map(
    ([, ...numbers]) => numbers.map(Number) as [number, number, number, number],
  );
  return { source, texts, rects };
}
