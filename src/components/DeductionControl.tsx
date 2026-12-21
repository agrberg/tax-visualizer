import { useId } from 'react';
import { MoneyInput } from './MoneyInput';
import { taxTablesFor } from 'ledger-tax/tax/years';
import { formatCurrency } from 'ledger-tax/tax/format';
import type { FilingStatus } from 'ledger-tax/tax/types';

interface DeductionControlProps {
  value: number | null;
  onChange: (v: number | null) => void;
  filingStatus: FilingStatus;
  taxYear: number;
}

/**
 * Choose between the standard deduction (default) and an itemized amount. A two-segment radio
 * group ("Standard" / "Itemized") backed by native radios for single-select semantics and
 * arrow-key navigation. Standard shows the amount as help text; Itemized swaps in a MoneyInput
 * pre-seeded with the standard amount. The text and input share a height (min-h-10, matching
 * the input) so toggling between them doesn't shift the layout.
 *
 * Domain note: the standard deduction is a floor every filer can take, so itemizing only helps
 * when the total exceeds it — a rational filer's deduction is always >= standard. We seed the
 * itemized field from the standard and still allow any value >= 0 without warning; entering
 * less than the standard is the user's call.
 *
 * `useId` names the radio group per instance so two controls on the page — the income form and
 * the import review modal — don't merge into one native radio group.
 */
export function DeductionControl({ value, onChange, filingStatus, taxYear }: DeductionControlProps) {
  const groupName = useId();
  const inputId = useId();
  const standardAmount = taxTablesFor(taxYear).standardDeduction[filingStatus];
  const isItemized = value !== null;

  const segment = (label: string, active: boolean, onSelect: () => void) => (
    <label className="button toggle flex-1 justify-center">
      <input type="radio" name={groupName} checked={active} onChange={onSelect} />
      {label}
    </label>
  );

  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="Deduction type" className="flex gap-2">
        {segment('Standard', !isItemized, () => onChange(null))}
        {segment('Itemized', isItemized, () => onChange(standardAmount))}
      </div>
      {isItemized ? (
        <MoneyInput
          id={inputId}
          value={value}
          allowNegative={false}
          ariaLabel="Itemized deduction amount"
          onChange={onChange}
        />
      ) : (
        <p className="m-0 flex min-h-10 items-center text-xs text-ink-muted">
          Standard deduction: {formatCurrency(standardAmount)}
        </p>
      )}
    </div>
  );
}
