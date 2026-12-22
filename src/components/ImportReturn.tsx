import { Fragment, useRef, useState } from 'react';
import { Modal } from 'ledger-kit';
import { MoneyInput } from './MoneyInput';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { SOURCE_META } from 'ledger-tax/tax/format';
import { FILING_STATUS_LABELS, FILING_STATUSES, isFilingStatus } from 'ledger-tax/tax/filingStatus';
import { AVAILABLE_YEARS, taxTablesFor } from 'ledger-tax/tax/years';
import { ALL_SOURCES, allowsNegativeAmount, type IncomeSource, type TaxInput } from 'ledger-tax/tax/types';
import { parse1040 } from '../import/parse1040';
import { SHOWN_SOURCES } from '../shownSources';
import { mergeParsedInput, type ParsedReturn } from '../import/parsedReturn';
import { DeductionControl } from './DeductionControl';
import demo2019Url from '../import/fixtures/1040-2019.pdf?url';
import demo2025Url from '../import/fixtures/1040-2025.pdf?url';

const MAX_BYTES = 10 * 1024 * 1024;

const DEMO_RETURNS = [
  { year: 2025, url: demo2025Url },
  { year: 2019, url: demo2019Url },
];

interface ImportReturnProps {
  current: TaxInput;
  onApply: (next: TaxInput) => void;
}

interface Review {
  draft: TaxInput;
  provenance: ParsedReturn['provenance'];
  // Field names present in the parsed return. A plain string set: it's only ever queried by
  // `.has(...)` with known TaxInput keys, so widening avoids an unsound `keyof TaxInput` cast
  // over `Object.keys` (which is typed `string[]`).
  detected: Set<string>;
  assumed: ParsedReturn['assumed'];
  warnings: string[];
}

export function ImportReturn({ current, onApply }: ImportReturnProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);

  async function handleFile(file: File) {
    if (parsing) return;
    setError(null);
    setNotice(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('That file is larger than 10 MB — please choose a smaller PDF.');
      return;
    }
    setParsing(true);
    try {
      const result = await parse1040(file);
      const detected = new Set(Object.keys(result.fields));
      // The PDF read fine but no income figures came out (scanned image / odd layout).
      // Skip the editing modal — it would be a wall of empty fields that reads as success.
      // Point the user at the by-hand fallback below instead.
      if (!ALL_SOURCES.some((s) => detected.has(s))) {
        setNotice(
          "We couldn't read income figures from this PDF — it may be a scanned image or an unusual layout. You can enter your values by hand below.",
        );
        return;
      }
      // Seed the draft from a zeroed income base (keeping filing status / tax year)
      // so undetected sources start at 0 — matching the "Not found on your return"
      // hint — rather than silently carrying the current/default amounts into the
      // imported scenario. Detected fields overlay on top.
      const zeroedBase: TaxInput = { ...current };
      for (const source of ALL_SOURCES) zeroedBase[source] = 0;
      // Reset the deduction to standard too, so an undetected line 12 matches the review's
      // "defaulting to standard deduction" hint rather than silently carrying the current value.
      zeroedBase.deduction = null;
      setReview({
        // A capital loss keeps its sign through the review and Apply; the engine nets it.
        draft: mergeParsedInput(zeroedBase, result.fields),
        provenance: result.provenance,
        detected,
        assumed: result.assumed,
        warnings: result.warnings,
      });
    } catch (err) {
      console.error('[1040 import] parse failed:', err);
      setError("Couldn't read that PDF. You can still enter your values by hand.");
    } finally {
      setParsing(false);
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function setField(patch: Partial<TaxInput>) {
    setReview((r) => (r ? { ...r, draft: { ...r.draft, ...patch } } : r));
  }

  function apply() {
    if (!review) return;
    onApply(mergeParsedInput(current, review.draft));
    setReview(null);
  }

  // Whether the draft's deduction is an itemized amount (above the standard for its own
  // filing status/year), computed live off the current draft rather than a value frozen at
  // parse time — so it can't go stale as the user edits filing status, year, or the amount
  // itself in this modal.
  const draftStandardDeduction = review
    ? taxTablesFor(review.draft.taxYear).standardDeduction[review.draft.filingStatus]
    : null;
  const deductionIsItemized =
    review !== null && review.draft.deduction !== null && review.draft.deduction > (draftStandardDeduction ?? 0);

  return (
    <>
      <div className="space-y-2">
        <div className="field__label">Start from last year's return</div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDrop={onDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          className={`button flex w-full flex-col items-center gap-1.5 border-dashed px-3 py-6 text-center ${
            dragging ? 'bg-marker-fill' : ''
          }`}
        >
          <span>{parsing ? 'Reading…' : 'Drop your 1040 PDF here, or click to choose'}</span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = '';
          }}
        />
        <p className="m-0 text-xs font-semibold text-fail" aria-live="polite">
          {error}
        </p>
        {notice && (
          <p className="field-readout text-xs" aria-live="polite">
            {notice}
          </p>
        )}
        <p className="text-xs text-ink-muted">
          Reads income figures only, in your browser — nothing is uploaded. You'll confirm the values before they're
          applied.
        </p>
        <div className="text-xs text-ink-muted">
          <p className="m-0">
            Want to try it out? You can use our demo 1040s. Watch the network tab to see that all parsing is done in the
            browser.
          </p>
          <p className="m-0">
            {DEMO_RETURNS.map(({ year, url }, index) => (
              <Fragment key={year}>
                {index > 0 && ' • '}
                <a href={url} target="_blank" rel="noopener" className="underline" aria-label={`${year} demo 1040`}>
                  {year}
                </a>
              </Fragment>
            ))}
          </p>
        </div>
      </div>

      <Modal
        open={!!review}
        onClose={() => setReview(null)}
        labelledBy="import-review-title"
        className="max-w-2xl"
        header={
          review && (
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div id="import-review-title" className="dialog__title m-0">
                  Review imported values
                </div>
                <p className="text-xs text-ink-muted">
                  Found {SHOWN_SOURCES.filter((s) => review.detected.has(s)).length} of {SHOWN_SOURCES.length} income
                  figures from your {review.draft.taxYear} return. Edit anything below, then apply.
                </p>
              </div>
              <button type="button" className="button button--quiet shrink-0" onClick={() => setReview(null)}>
                Close
              </button>
            </div>
          )
        }
        footer={
          review && (
            <div className="dialog__actions m-0">
              <button type="button" className="button" onClick={() => setReview(null)}>
                Cancel
              </button>
              <button type="button" className="button font-semibold" onClick={apply}>
                Import
              </button>
            </div>
          )
        }
      >
        {review && (
          <div className="space-y-4">
            {review.warnings.length > 0 && (
              <ul className="field-readout m-0 list-none space-y-1 text-xs">
                {review.warnings.map((w, i) => (
                  <li key={i}>⚠ {w}</li>
                ))}
              </ul>
            )}

            <div className="field m-0">
              <label htmlFor="import-filing-status" className="field__label">
                Filing status
              </label>
              <Select
                value={review.draft.filingStatus}
                onValueChange={(v) => {
                  if (isFilingStatus(v)) setField({ filingStatus: v });
                }}
              >
                <SelectTrigger id="import-filing-status">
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
              <DetectedNote
                detected={review.detected.has('filingStatus')}
                provenance={review.provenance.filingStatus}
                fallback="Couldn't detect — please choose"
              />
            </div>

            <div className="field m-0">
              <label htmlFor="import-tax-year" className="field__label">
                Tax year
              </label>
              <Select value={String(review.draft.taxYear)} onValueChange={(v) => setField({ taxYear: Number(v) })}>
                <SelectTrigger id="import-tax-year">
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
              <DetectedNote
                detected={review.detected.has('taxYear')}
                provenance={review.provenance.taxYear}
                fallback="Couldn't detect — please choose"
              />
            </div>

            <div className="field m-0">
              <p className="field__label m-0">Deduction</p>
              <DeductionControl
                value={review.draft.deduction}
                onChange={(d) => setField({ deduction: d })}
                filingStatus={review.draft.filingStatus}
                taxYear={review.draft.taxYear}
              />
              <DetectedNote
                detected={review.detected.has('deduction')}
                provenance={
                  // Derive live from the current draft (via deductionIsItemized / the null
                  // check) so editing the control in the modal never leaves a stale note. Guard
                  // the interpolation so a detected field with no provenance string doesn't
                  // render "undefined — ...".
                  review.provenance.deduction &&
                  (review.draft.deduction === null
                    ? `${review.provenance.deduction} — using the standard deduction`
                    : deductionIsItemized
                      ? `${review.provenance.deduction} (itemized)`
                      : review.provenance.deduction)
                }
                fallback="Couldn't detect — defaulting to standard deduction"
              />
            </div>

            {SHOWN_SOURCES.map((source) => {
              const detected = review.detected.has(source);
              return (
                <ReviewMoneyField
                  key={source}
                  source={source}
                  value={review.draft[source]}
                  detected={detected}
                  provenance={detected ? review.provenance[source] : undefined}
                  assumed={review.assumed[source]}
                  onChange={(n) => setField({ [source]: n })}
                />
              );
            })}
          </div>
        )}
      </Modal>
    </>
  );
}

function ReviewMoneyField({
  source,
  value,
  detected,
  provenance,
  assumed,
  onChange,
}: {
  source: IncomeSource;
  value: number;
  detected: boolean;
  provenance: string | undefined;
  assumed?: boolean;
  onChange: (n: number) => void;
}) {
  return (
    <div className="field m-0">
      <div className="flex items-center gap-2">
        <span className={`size-2.5 rounded-full ${SOURCE_META[source].swatch}`} aria-hidden />
        <label htmlFor={`import-${source}`} className="field__label">
          {SOURCE_META[source].label}
        </label>
      </div>
      <MoneyInput
        id={`import-${source}`}
        value={value}
        allowNegative={allowsNegativeAmount(source)}
        onChange={onChange}
      />
      <DetectedNote
        detected={detected}
        provenance={provenance}
        assumed={assumed}
        fallback="Not found on your return — enter if it applies"
      />
    </div>
  );
}

/**
 * The provenance line under a reviewed field: a "from <source>" in the pass color when confidently detected,
 * a note-colored "assumed … — verify" when the value came from a lower-confidence path (older-form
 * fallback, or 1040 capital gain read as long-term), nothing if detected but the source is
 * unknown, or a muted fallback when it wasn't detected at all.
 */
function DetectedNote({
  detected,
  provenance,
  fallback,
  assumed,
}: {
  detected: boolean;
  provenance: string | undefined;
  fallback: string;
  assumed?: boolean;
}) {
  if (detected) {
    if (!provenance) return null;
    return assumed ? (
      <p className="field__hint m-0 text-xs font-semibold not-italic text-note">assumed from {provenance} — verify</p>
    ) : (
      <p className="field__hint m-0 text-xs not-italic text-pass">from {provenance}</p>
    );
  }
  return <p className="field__hint m-0 text-xs">{fallback}</p>;
}
