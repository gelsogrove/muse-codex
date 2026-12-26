import { pdf } from './pdf';
import { readPdf } from './pdfTestReader';

const write = (text: string) => readPdf(pdf([{ x: 10, y: 20, size: 12, font: 'regular', text }], []));

describe('pdf', () => {
  it('writes one A4 page whose table points at each object', () => {
    const { source } = write('Museo');

    expect(source.startsWith('%PDF-1.4\n')).toBe(true);
    expect(source.endsWith('%%EOF\n')).toBe(true);
    expect(source).toContain('/MediaBox [0 0 595 842]');
    expect(source).toContain('/Count 1');
    const table = Number(/startxref\n(\d+)/.exec(source)![1]);
    expect(source.indexOf('xref\n')).toBe(table);
    const offsets = [...source.matchAll(/^(\d{10}) 00000 n $/gm)].map(([, offset]) => Number(offset));
    expect(offsets.map((offset) => source.slice(offset, offset + 7))).toEqual(
      offsets.map((_offset, index) => `${index + 1} 0 obj`),
    );
  });

  it('measures positions from the top left of the page', () => {
    const { source, rects } = readPdf(pdf([{ x: 10, y: 20, size: 12, font: 'bold', text: 'A' }], [[30, 40, 5, 6]]));

    expect(source).toContain('10 822 Td');
    expect(rects).toEqual([[30, 796, 5, 6]]);
  });

  it('keeps the accents of the five languages and the typographic apostrophe', () => {
    const text = 'Mercoledì Miércoles Réservation Bestätigung Straße ’ €';

    expect(write(text).texts).toEqual([text]);
  });

  it('keeps the letters and the marks that the fonts write outside Latin-1', () => {
    const text = 'Œuvre cœur Šime šu Žana žal Ÿ ‘a’ “b” – —';

    expect(write(text).texts).toEqual([text]);
  });

  it('writes a narrow space as a space that does not break', () => {
    expect(write('Heure\u202f:').texts).toEqual(['Heure\u00a0:']);
  });

  it('writes accents typed as two characters as one', () => {
    expect(write('Jose\u0301').texts).toEqual(['José']);
  });

  it('neutralises brackets and backslashes, which would end or change the text', () => {
    const text = 'Anna) Tj (x \\ (y';
    const { source, texts } = write(text);

    expect(source).toContain('(Anna\\) Tj \\(x \\\\ \\(y) Tj');
    expect(texts).toEqual([text]);
  });

  it('writes a question mark for what the standard fonts cannot write', () => {
    expect(write('Łucja\n日').texts).toEqual(['?ucja??']);
  });
});
