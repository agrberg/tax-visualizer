import { useEffect, useMemo, useState } from 'react';
import { PartHeader, ScenarioManager, SiteHeader, ThemeToggle } from 'ledger-kit';
import { IncomeForm } from './components/IncomeForm';
import { ImportReturn } from './components/ImportReturn';
import { ShareLinkButton } from './components/ShareLinkButton';
import { OrdinaryTower } from './components/OrdinaryTower';
import { CapitalGainsTower } from './components/CapitalGainsTower';
import { OverallBreakdown } from './components/OverallBreakdown';
import { MarginalNextDollar } from './components/MarginalNextDollar';
import { SurchargeIndicators } from './components/SurchargeIndicators';
import { calculateTax } from 'ledger-tax/tax/calculate';
import { DEFAULT_TAX_YEAR, taxTablesFor } from 'ledger-tax/tax/years';
import { axisMaxFor } from './components/tower';
import { loadInput, saveInput, scenarioStore } from './storage';
import { parseShareHash } from './shareLink';
import type { TaxInput } from 'ledger-tax/tax/types';

// A deliberately-tuned example so a first-time visitor lands on the tool's most
// instructive state. With the 2026 single-filer tables, ordinary taxable income
// ($53k − $16.1k standard deduction = $36.9k) sits below
// the $49,450 top of the 0% capital-gains rate, while the gains stack on top of it spills
// past that ceiling — so gains are split across the 0% and 15% zones and the next ordinary
// dollar bumps a gain from 0% to 15% (a ~27% marginal cost on a 12% bracket). All seven
// sources are populated to contrast ordinary-rate short-term gains / non-qualified
// dividends against the preferential long-term gains / qualified dividends.
const DEFAULT_INPUT: TaxInput = {
  filingStatus: 'single',
  taxYear: DEFAULT_TAX_YEAR,
  // This app shows federal tax only, so the state, local and municipal fields stay empty.
  state: null,
  locality: null,
  localRate: 0,
  wages: 40000,
  retirementIncome: 8000,
  interest: 2000,
  treasuryInterest: 0,
  nonQualifiedDividends: 1000,
  shortTermGains: 2000,
  qualifiedDividends: 3000,
  longTermGains: 18000,
  inStateMuniInterest: 0,
  outOfStateMuniInterest: 0,
  deduction: null,
};

function App() {
  // A shared link (#v=1&filing=…) wins over any locally-saved input on first load.
  const [sharedInput] = useState(() => parseShareHash(window.location.hash));
  const [input, setInput] = useState<TaxInput>(() => sharedInput ?? loadInput() ?? DEFAULT_INPUT);
  // The loaded scenario's name — set by ScenarioManager on load/save, cleared here on import.
  const [selectedName, setSelectedName] = useState<string | null>(null);

  // Consume the shared-link hash once applied, so a reload/edit reverts to normal
  // localStorage behavior and the address bar isn't stuck on the shared state.
  useEffect(() => {
    if (parseShareHash(window.location.hash)) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    // Viewing a share link must not replace the visitor's own saved input; the first edit persists.
    if (input === sharedInput) return;
    saveInput(input);
  }, [input, sharedInput]);

  const result = useMemo(() => calculateTax(input), [input]);
  const axisMax = useMemo(() => axisMaxFor(result), [result]);

  return (
    <>
      <SiteHeader
        heading="Federal Tax Bracket Visualizer"
        subtitle="See how each dollar of income fills the ordinary and capital-gains brackets — and where the marginal cost of the next dollar lands."
      >
        <a href="https://github.com/agrberg/tax-visualizer">Source code</a>
        <ThemeToggle />
      </SiteHeader>

      <main className="page max-w-7xl">
        <div className="grid gap-x-8 lg:grid-cols-[20rem_1fr]">
          {/* inputs */}
          <section className="h-fit lg:sticky lg:top-6">
            <PartHeader part="I" title="Your income" />
            <ImportReturn
              current={input}
              onApply={(next) => {
                setInput(next);
                setSelectedName(null);
              }}
            />
            <div className="mt-6 border-t pt-4">
              <IncomeForm value={input} onChange={setInput} capitalGains={result.capitalGains} />
            </div>
            <div className="mt-2 border-t pt-4">
              <ShareLinkButton input={input} />
            </div>
            <div className="mt-6 border-t pt-4">
              <ScenarioManager
                current={input}
                store={scenarioStore}
                noun="inputs"
                selectedName={selectedName}
                onSelectedNameChange={setSelectedName}
                onLoad={setInput}
              />
            </div>
          </section>

          {/* visualization */}
          <div className="min-w-0">
            <section>
              <PartHeader part="II" title="Where your income goes" />
              <div className="grid gap-8 xl:grid-cols-[1fr_18rem]">
                <div>
                  <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-start sm:gap-6">
                    <OrdinaryTower result={result} />
                    <CapitalGainsTower result={result} axisMax={axisMax} />
                  </div>
                  <p className="mt-4 text-center text-xs text-ink-muted">
                    Hover or tap any slice for its per-bracket breakdown.
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="font-chrome text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Payroll tax &amp; surtaxes
                  </div>
                  <SurchargeIndicators surcharges={result.federal.surcharges} />
                </div>
              </div>
            </section>

            <section>
              <PartHeader part="III" title="Marginal cost of the next dollar" />
              <MarginalNextDollar result={result} />
            </section>

            <section>
              <PartHeader part="IV" title="Overall breakdown" />
              <OverallBreakdown result={result} />
            </section>
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <p className="m-0">
          Estimates for education, not tax advice. Federal only; excludes state tax, credits, and many deductions.{' '}
          {result.taxYear} figures per {taxTablesFor(input.taxYear).source}.
        </p>
      </footer>
    </>
  );
}

export default App;
