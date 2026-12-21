import { type ReactNode } from 'react';
import { Field } from 'ledger-kit';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { MoneyInput } from './MoneyInput';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { FILING_STATUS_LABELS, FILING_STATUSES, isFilingStatus } from 'ledger-tax/tax/filingStatus';
import { AVAILABLE_YEARS } from 'ledger-tax/tax/years';
import { SOURCE_META, formatCurrency } from 'ledger-tax/tax/format';
import {
  allowsNegativeAmount,
  PREFERENTIAL_SOURCES,
  type IncomeSource,
  type TaxInput,
  type TaxResult,
} from 'ledger-tax/tax/types';
import { DeductionControl } from './DeductionControl';
import { SHOWN_ORDINARY_SOURCES } from '../shownSources';

interface IncomeFormProps {
  value: TaxInput;
  onChange: (next: TaxInput) => void;
  /** The engine's capital-gains netting summary for the current input, for the netting note. */
  capitalGains: TaxResult['capitalGains'];
}

const FIELDSET = 'm-0 mb-2 min-w-0 border-0 p-0';
const LEGEND = 'mb-3 p-0 font-chrome text-xs font-semibold uppercase tracking-wide text-ink-muted';

function MoneyField({
  source,
  value,
  onChange,
}: {
  source: IncomeSource;
  value: number;
  onChange: (n: number) => void;
}) {
  const meta = SOURCE_META[source];
  return (
    <div className="field">
      <div className="flex items-center gap-2">
        <span className={`size-2.5 rounded-full ${meta.swatch}`} aria-hidden />
        <span className="flex items-center gap-0.5">
          <label htmlFor={source} className="field__label">
            {meta.label}
          </label>
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className="help-button" aria-label={`About ${meta.label}`} />
            </PopoverTrigger>
            <PopoverContent className="max-w-60 text-xs">{meta.hint}</PopoverContent>
          </Popover>
        </span>
      </div>
      <MoneyInput
        id={source}
        value={value}
        allowNegative={allowsNegativeAmount(source)}
        onChange={onChange}
        describedBy={`${source}-hint`}
      />
      {/* Same copy as the About popover, exposed to assistive tech on focus (the popover
          content isn't in the DOM until opened). */}
      <span id={`${source}-hint`} className="sr-only">
        {meta.hint}
      </span>
    </div>
  );
}

/**
 * Explains what the engine did with a capital *loss*: short- and long-term results net
 * against each other first (IRS Schedule D), and a residual net loss offsets income up to
 * $3,000 / $1,500 MFS (IRC §1211(b)) — limited by taxable income — with the rest carried
 * forward (IRC §1212(b)), which this single-year tool reports but doesn't yet apply. Shown
 * only when netting changed a taxable amount — i.e. a loss was present on at least one leg,
 * whether it merely offset a gain or produced a net loss. Reads the engine's already-computed
 * summary rather than recomputing, so form and results never disagree.
 */
function CapitalNettingNote({ capitalGains }: { capitalGains: TaxResult['capitalGains'] }) {
  const { netShortTerm, netLongTerm, taxableShortTerm, taxableLongTerm, lossDeduction, carryover } = capitalGains;
  const changed = netShortTerm !== taxableShortTerm || netLongTerm !== taxableLongTerm;
  if (!changed) return null;

  const carryoverTotal = carryover.shortTerm + carryover.longTerm;

  let body: ReactNode;
  if (lossDeduction <= 0 && carryoverTotal <= 0) {
    // A loss was present on a leg but only offset a gain — nothing left to deduct or carry.
    body = (
      <p>
        A capital loss offset part of your gains. Taxed after netting: {formatCurrency(taxableShortTerm)} short-term,{' '}
        {formatCurrency(taxableLongTerm)} long-term.
      </p>
    );
  } else if (lossDeduction > 0) {
    body = (
      <p>
        Your capital results net to a loss. {formatCurrency(lossDeduction)} offsets ordinary income this year (max
        $3,000; $1,500 if filing separately)
        {carryoverTotal > 0 && <> and {formatCurrency(carryoverTotal)} would carry to future years</>}. Loss carryovers
        aren&apos;t applied yet, so any carryover is informational.
      </p>
    );
  } else {
    body = (
      <p>
        Your capital results net to a loss. None offsets income this year (taxable income is already $0), so the full{' '}
        {formatCurrency(carryoverTotal)} would carry to future years. Loss carryovers aren&apos;t applied yet, so any
        carryover is informational.
      </p>
    );
  }

  return (
    <div role="note" className="field-readout space-y-1 text-xs">
      <p className="font-semibold">Capital gains netted</p>
      {body}
    </div>
  );
}

export function IncomeForm({ value, onChange, capitalGains }: IncomeFormProps) {
  const set = (patch: Partial<TaxInput>) => onChange({ ...value, ...patch });

  return (
    <div>
      <Field label="Tax year">
        {(control) => (
          <Select value={String(value.taxYear)} onValueChange={(v) => set({ taxYear: Number(v) })}>
            <SelectTrigger {...control}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {AVAILABLE_YEARS.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>

      <Field label="Filing status">
        {(control) => (
          <Select
            value={value.filingStatus}
            onValueChange={(v) => {
              if (isFilingStatus(v)) set({ filingStatus: v });
            }}
          >
            <SelectTrigger {...control}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILING_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {FILING_STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>

      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>Ordinary income (marginal rates)</legend>
        {SHOWN_ORDINARY_SOURCES.map((f) => (
          <MoneyField key={f} source={f} value={value[f]} onChange={(n) => set({ [f]: n })} />
        ))}
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>Preferential income (0 / 15 / 20%)</legend>
        {PREFERENTIAL_SOURCES.map((f) => (
          <MoneyField key={f} source={f} value={value[f]} onChange={(n) => set({ [f]: n })} />
        ))}
      </fieldset>

      <CapitalNettingNote capitalGains={capitalGains} />

      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>Deductions</legend>
        <DeductionControl
          value={value.deduction}
          onChange={(d) => set({ deduction: d })}
          filingStatus={value.filingStatus}
          taxYear={value.taxYear}
        />
      </fieldset>
    </div>
  );
}
