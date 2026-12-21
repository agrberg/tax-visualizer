import { mapPageItems, type TextItem } from '../rows';

const FIXTURE_URLS = import.meta.glob<string>('./1040-*.pdf', { query: '?inline', import: 'default', eager: true });

function fixtureBytes(year: number): Uint8Array {
  const dataUrl = FIXTURE_URLS[`./1040-${year}.pdf`];
  if (!dataUrl) throw new Error(`No 1040 fixture for ${year}`);
  return Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (char) => char.charCodeAt(0));
}

/**
 * Parse a committed fixture PDF to the importer's `TextItem[]` in a plain Node process, through the
 * same `mapPageItems` the browser path uses. pdf.js's `legacy` build runs on the main thread without
 * the worker asset that `../pdfText.ts` depends on.
 */
export async function readFixtureItems(year: number): Promise<TextItem[]> {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loadingTask = getDocument({ data: fixtureBytes(year), verbosity: 0 });
  try {
    const pdf = await loadingTask.promise;
    const items: TextItem[] = [];
    for (let page = 1; page <= pdf.numPages; page++) {
      const content = await (await pdf.getPage(page)).getTextContent();
      items.push(...mapPageItems(content.items, page));
    }
    return items;
  } finally {
    await loadingTask.destroy();
  }
}
