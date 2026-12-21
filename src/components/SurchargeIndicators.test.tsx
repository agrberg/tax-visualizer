import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { SurchargeIndicators } from './SurchargeIndicators';
import { calculateTax } from 'ledger-tax/tax/calculate';
import { formatCurrency } from 'ledger-tax/tax/format';
import { makeInput } from 'ledger-tax/tax/testUtils';

describe('SurchargeIndicators', () => {
  it('shows each tax that applies in whole dollars with no plus sign, so it lines up with the figures above it', () => {
    const result = calculateTax(
      makeInput({ filingStatus: 'mfj', wages: 324485, interest: 100000, longTermGains: 16921 }),
    );
    const { container } = render(<SurchargeIndicators surcharges={result.federal.surcharges} />);
    const totals = [...container.querySelectorAll('dd.text-note')].map((dd) => dd.textContent);
    const applying = result.federal.surcharges.filter((s) => s.applies);
    expect(applying).toHaveLength(4);
    expect(totals).toEqual(applying.map((s) => formatCurrency(s.amount)));
    for (const text of totals) expect(text).toMatch(/^\$[\d,]+$/);
  });
});
