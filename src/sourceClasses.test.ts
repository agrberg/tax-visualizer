import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SOURCE_META } from 'ledger-tax/tax/format';

const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

// Tailwind skips node_modules, so the bg-src-* names in ledger-tax's format.ts only become CSS when index.css names it.
it('points Tailwind at the file that holds the source class names', () => {
  expect(Object.values(SOURCE_META).every(({ fill }) => fill.startsWith('bg-src-'))).toBe(true);
  expect(css).toContain("@source '../node_modules/ledger-tax/src/tax/format.ts';");
});
