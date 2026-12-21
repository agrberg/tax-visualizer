# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository visibility

This repo (`agrberg/tax-visualizer`) is public. Avoid personal or sensitive tax specifics in filed issues, commit messages, and committed docs — use synthetic figures in examples.

## Commands

```bash
npm run dev            # Dev server (Vite, hot reload)
npm run build          # Type-check (tsc -b) + production build
npm run lint           # oxlint
npm run format         # Prettier, write formatting fixes
npm run format:check   # Prettier, check only (used in CI)
npm test               # Vitest, run once
npm run test:watch     # Vitest, watch mode
npm run test:coverage  # Vitest with a V8 coverage report (no thresholds)
npm run check          # format:check, lint, build, and test together
npm run all            # check, then e2e and e2e:a11y
npm run e2e            # Playwright smoke tests against the built site (CSP, no outside requests, PDF import)
npm run e2e:a11y       # Informational axe accessibility scan (findings do not block CI)
```

Run a single test file: `npx vitest run src/App.test.tsx`

Before every commit, `npm run check` (format:check, lint, build, test) must pass. CI runs the same checks plus `e2e` and the informational `a11y` scan on pull requests, and the deploy workflow runs format, lint, and tests on pushes to `main`.

The Node version is pinned in `.tool-versions`.

## Git worktrees

Parallel workstreams live in git worktrees under `.claude/worktrees/` (already gitignored), not as
sibling directories next to this repo. Use the `EnterWorktree` tool to create them.

## Architecture

**Frontend-only SPA** — no backend, no API. All tax computation is pure client-side TypeScript. State persists to `localStorage` and URL hash only.

The tax engine and year tables come from `ledger-tax`, a git dependency pinned to a release tag. It is pure (no React, no DOM, no side effects): `TaxInput` in, `TaxResult` out. Change tax code or figures in that repo, tag a release, and bump the pin here. The UI in `src/` and
`src/components/` never does tax math.

Module map, the engine pipeline, and the PDF 1040 import design (year-first detection, id-by-year
field map, label cross-checks) live in [ARCHITECTURE.md](ARCHITECTURE.md). Adding a new tax year: run the Tax year workflow or `npm run fetch-year` in ledger-tax (see "Add a tax year" in its [README](https://github.com/agrberg/ledger-tax#add-a-tax-year)), tag a release there, and bump the pin here.

Styling comes from the shared `ledger-kit` package (git dependency; classes such as `.button`, `.field`, `.ledger-table`, `.popover`, `.dialog`) plus Tailwind utilities on its tokens. There is no shadcn and no `@/` path alias: use relative imports. The radix `Select`/`Popover` wrappers in `src/components/ui/` stay app-local. A general component the theme lacks goes into `ledger-kit`, not an app override.

### Persistence and sharing

- `storage.ts` — `localStorage` load/save for `TaxInput`, and `scenarioStore` for named scenarios (the `ScenarioManager` UI and its save, rename, remove logic are in `ledger-kit`)
- `shareLink.ts` — URL-hash codec for encoding input into a shareable link (`#v=1&...`)
- `src/import/` — PDF 1040 import (bundled `pdfjs-dist`, lazily code-split, client-side only)

## Keeping docs in sync

README.md's "Where things live" and ARCHITECTURE.md's module map describe the current
file/module structure. Before finishing a feature, check whether they still describe it
accurately — and update them if not — when you: add a new file/module under `src/`, change
what an existing module is responsible for, or add/remove a user-facing feature. Routine logic
changes, bug fixes, and refactors that don't change a module's shape don't need this check.

## Readability conventions

Naming and cleanup preferences applied across this codebase:

- **Names carry the meaning** so a clarifying comment isn't needed. Non-trivial locals and every
  function/constant get a descriptive, accurate name (`amountForId` not `amountForLine`,
  `setField` not `setMoney`, `itemIndex`/`checkToken` not `idx`/`tok`). A name reused with
  different meanings gets a distinct one each time.
- **But don't over-rename.** Single-letter `i`/`c`/`t` are fine in short inline callbacks that just
  grab `.text` (± trim); match the file's existing style. Keep diffs minimal — don't churn what
  already reads fine.
- **Regexes become named module constants** with a `https://regexper.com/#…` link where first
  introduced; dedupe a pattern used more than once.
- **Remove dead, duplicate, or needlessly-coupled code**: redundant operations, duplicate types
  (alias instead), and back-compat re-export shims (import from the owner module — that's the point
  of splitting a file).
- **Efficiency with judgment**: compute once, order predicate checks cheapest-first, don't reassign
  parameters (`const t = text.trim()`); but don't micro-optimize non-issues.
- **Formatting is Prettier's job.** Run `npx prettier --write` on every touched file, Markdown
  included (GFM tables and their `---` separators reflow to the widest cell, so a one-cell edit
  ripples the whole column). `arrowParens: "always"` is enforced — keep `(i) =>`.

## Testing conventions

Two Vitest environments (configured in `vite.config.ts`):

- **Node** (`*.test.ts`) — for pure tax-logic tests; fast, no DOM
- **jsdom** (`*.test.tsx`) — for component tests; setup file at `src/test/setup.ts`

Test files live alongside source files, not in a separate `__tests__/` directory. Playwright specs (smoke checks on the built site and the axe scan in light and dark) live in `e2e/`.

## Implemented features

**`TaxInput` shape:**

```
{ filingStatus, taxYear, deduction, wages, retirementIncome, interest, nonQualifiedDividends,
  shortTermGains, qualifiedDividends, longTermGains }
```

`shortTermGains` and `longTermGains` may be negative (losses); all other income fields are ≥ 0.
`deduction` is `null` for the standard deduction or a number for a custom (itemized) amount.

- **Filing status**: single, MFJ, MFS, HoH (drives standard deduction, bracket widths, and surcharge thresholds)
- **Deduction**: take the standard deduction (varies by filing status and tax year) or enter a custom (itemized) amount
- **Capital-gains netting**: ST/LT net against each other first; residual net loss capped at $3k/year ($1.5k MFS) per §1211(b)
- **Preferential rates**: 0/15/20% LTCG/qualified-dividend ladder stacks on top of ordinary income
- **Capital-gains bump**: an extra ordinary dollar can push capital gains into a higher preferential bracket, raising the effective marginal rate; computed and displayed separately
- **Surcharges**: Social Security (6.2% on wages up to cap), Medicare (1.45% on wages), Additional Medicare Tax (0.9% on wages over threshold), NIIT (3.8% on NII over threshold)
- **Marginal rate display**: next-dollar cost broken down by income type
- **Named scenarios**: save/load/rename/delete via localStorage
- **Share links**: full input encoded in URL hash
- **Theme**: light, dark, or system, chosen with the header toggle (`ledger-kit`)
- **PDF 1040 import**: drag-drop to extract income fields from a filed return
- **Tax years**: 2019–2026

## Out of scope (by design)

- State income tax
- Tax credits (EITC, child tax credit, etc.)
- Phase-outs and AMT

<!-- ledger-kit:start -->

## Shared standards

Managed by ledger-kit. Edit them in the ledger-kit repo, then run `npx ledger-kit sync` here.

- Before you finish, run `npm run check` (format, lint, build, test). CI adds `npm run all` (check plus both Playwright suites).
- The repository is public: use invented figures only, with no real names, pay, or tax figures in any file, commit message, or issue.
- The site makes no network request, runs no analytics, and loads no CDN font. The build adds a strict Content-Security-Policy, and an end-to-end test fails on any outside request.
- The Node version lives in `.tool-versions` and nowhere else. Docs do not name a version.
- Prettier sets the style: single quotes, 120 columns.
- Names carry the meaning. A comment explains a reason, never an action.
- Tests sit beside the source and go through its public entry points. Do not add an export only for a test.
- Shared styles and components change in ledger-kit, which is tagged. An app bumps its pin only when it needs the change.
- A change that moves code updates `ARCHITECTURE.md` in the same pull request.

<!-- ledger-kit:end -->
