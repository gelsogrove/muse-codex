/** A PDF of one A4 page, with the standard fonts and no library. Positions are in points from the top left. */

const PAGE = { width: 595, height: 842 };

const FONTS = { regular: 'Helvetica', bold: 'Helvetica-Bold', code: 'Courier-Bold' };

export interface PdfText {
  x: number;
  /** Where the line of the text stands. */
  y: number;
  size: number;
  font: keyof typeof FONTS;
  text: string;
}

export type PdfRect = [x: number, y: number, width: number, height: number];

// The characters of the texts whose byte in WinAnsiEncoding is not their Unicode number.
const WIN_ANSI: Record<string, string> = {
  '€': '\x80',
  'Š': '\x8a',
  'Œ': '\x8c',
  'Ž': '\x8e',
  '‘': '\x91',
  '’': '\x92',
  '“': '\x93',
  '”': '\x94',
  '–': '\x96',
  '—': '\x97',
  'š': '\x9a',
  'œ': '\x9c',
  'ž': '\x9e',
  'Ÿ': '\x9f',
  '\u202f': '\xa0',
};

/** A text as a string of the file: one character for each byte, '?' for what the fonts cannot write. */
function literal(text: string): string {
  const bytes = text
    .normalize('NFC')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, (character) => WIN_ANSI[character] ?? '?')
    // These end or change a string.
    .replace(/[\\()]/g, '\\$&');
  return `(${bytes})`;
}

export function pdf(texts: PdfText[], rects: PdfRect[]): Uint8Array<ArrayBuffer> {
  const names = Object.keys(FONTS);
  // PDF measures from the bottom of the page.
  const content = [
    ...rects.map(([x, y, width, height]) => `${x} ${PAGE.height - y - height} ${width} ${height} re`),
    // One fill for all, so that no line shows between rectangles that touch.
    'f',
    ...texts.map(
      ({ x, y, size, font, text }) =>
        `BT /F${names.indexOf(font)} ${size} Tf ${x} ${PAGE.height - y} Td ${literal(text)} Tj ET`,
    ),
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Contents 4 0 R ` +
      `/Resources << /Font << ${names.map((_name, index) => `/F${index} ${index + 5} 0 R`).join(' ')} >> >> >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ...Object.values(FONTS).map(
      (name) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`,
    ),
  ];

  let file = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  file += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  return Uint8Array.from(file, (character) => character.charCodeAt(0));
}
