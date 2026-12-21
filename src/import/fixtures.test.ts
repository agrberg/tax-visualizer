import { describe, it, expect, beforeAll } from 'vitest';
import type { TaxInput } from 'ledger-tax/tax/types';
import { setImportLogging } from './importLog';
import { ReturnExtractor } from './extract1040';
import { Form1040 } from './form1040';
import { readFixtureItems } from './fixtures/readPdfInNode';

beforeAll(() => setImportLogging(false));

const extractFixture = async (year: number) => ReturnExtractor.extract(Form1040.from(await readFixtureItems(year)));

// Both fixtures are demo copies of the same return, each with a Schedule D, so they carry the same income.
// They differ only in the printed deduction (the 2025 MFJ standard amount, a custom one for 2019) and in
// filing status: the 2019 form draws its checked box as vector art, so no text marks it and it is not read.
const SHARED_FIELDS: Partial<TaxInput> = {
  wages: 50000,
  interest: 1000,
  qualifiedDividends: 5000,
  nonQualifiedDividends: 1000,
  retirementIncome: 700,
  shortTermGains: -500,
  longTermGains: 3000,
};

describe('demo 1040 fixtures, read through the real pdf.js', () => {
  it('reads 2019 from the face and Schedule D', async () => {
    const { fields, provenance, assumed, warnings } = await extractFixture(2019);

    expect(fields).toEqual({ ...SHARED_FIELDS, taxYear: 2019, deduction: 31500 });
    expect(provenance.wages).toBe('1040 line 1');
    expect(provenance.deduction).toBe('1040 line 9');
    expect(provenance.shortTermGains).toBe('Schedule D line 7 (net short-term)');
    expect(provenance.longTermGains).toBe('Schedule D line 15 (net long-term)');
    expect(assumed).toEqual({});
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('net short-term capital loss of $500');
  });

  it('reads 2025 from the face and Schedule D', async () => {
    const { fields, provenance, assumed, warnings } = await extractFixture(2025);

    expect(fields).toEqual({ ...SHARED_FIELDS, filingStatus: 'mfj', taxYear: 2025, deduction: null });
    expect(provenance.wages).toBe('1040 line 1z');
    expect(provenance.deduction).toBe('1040 line 12e');
    expect(provenance.shortTermGains).toBe('Schedule D line 7 (net short-term)');
    expect(provenance.longTermGains).toBe('Schedule D line 15 (net long-term)');
    expect(assumed).toEqual({});
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('net short-term capital loss of $500');
  });
});
