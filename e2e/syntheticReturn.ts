type Cell = [text: string, x: number, y: number];

// Synthetic figures laid out like the face of a 2025 Form 1040. A real return never goes in this repo.
const FACE_CELLS: Cell[] = [
  ['Form 1040', 40, 740],
  ['U.S. Individual Income Tax Return', 120, 740],
  ['2025', 300, 720],
  ['Single', 90, 700],
  ['X', 70, 700],
  ['1z', 40, 600],
  ['Add lines 1a through 1h', 70, 600],
  ['118,000', 520, 600],
  ['2b', 40, 560],
  ['Taxable interest', 70, 560],
  ['2,100', 520, 560],
  ['3a', 40, 520],
  ['Qualified dividends', 70, 520],
  ['8,000', 520, 520],
  ['3b', 40, 500],
  ['Ordinary dividends', 70, 500],
  ['9,500', 520, 500],
  ['Form 1040 (2025)', 40, 40],
];

/** A one-page PDF with a Helvetica text layer, so pdf.js has real text items to read. */
export function syntheticReturnPdf(): Buffer {
  const escape = (text: string) => text.replace(/[\\()]/g, (char) => `\\${char}`);
  const content = FACE_CELLS.map(([text, x, y]) => `BT /F1 10 Tf ${x} ${y} Td (${escape(text)}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, index) => {
    const offset = Buffer.byteLength(pdf);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf);
}
