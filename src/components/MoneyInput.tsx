import { NumberInput } from 'ledger-kit';

/**
 * A whole-dollar amount for the income form and the import review. A `TaxInput` amount of 0 means none, so 0 shows as
 * an empty box with a "0" placeholder. `allowNegative` is for the fields that can be a loss.
 */
export function MoneyInput({
  id,
  value,
  allowNegative,
  onChange,
  className,
  describedBy,
  ariaLabel,
}: {
  id: string;
  value: number;
  allowNegative: boolean;
  onChange: (n: number) => void;
  className?: string;
  describedBy?: string;
  /** Accessible name for callers without a visible <label htmlFor> (e.g. the deduction inputs). */
  ariaLabel?: string;
}) {
  return (
    <NumberInput
      id={id}
      value={value === 0 ? null : value}
      onValue={(amount) => onChange(amount ?? 0)}
      allowBlank
      allowNegative={allowNegative}
      prefix="$"
      placeholder="0"
      className={['field__input', className].filter(Boolean).join(' ')}
      aria-describedby={describedBy}
      aria-label={ariaLabel}
    />
  );
}
