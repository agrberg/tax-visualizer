# Federal Tax Bracket Visualizer

A frontend-only app that shows how income flows through US federal tax brackets:

- Pick the **tax year** (2019–2027) — brackets, deductions, thresholds, and
  rates all switch to that year's figures.
- Take the **standard deduction** for your filing status, or switch to
  **itemized** and enter your own amount.
- **Ordinary income** (wages, interest, non-qualified dividends, short-term gains)
  filling the 10–37% marginal brackets.
- **Qualified dividends & long-term capital gains** stacked on top of ordinary
  income, filling the 0/15/20% capital-gains ladder, with the room remaining at
  the 0% and 15% levels.
- **Surcharge indicators** for Social Security, Medicare, the Net Investment Income
  Tax (3.8%), and the Additional Medicare Tax (0.9%), each showing its calculation, or
  why it doesn't apply.
- A per-source breakdown with each piece's own effective rate and the overall
  weighted rate.
- Save, reload, rename, and delete named **scenarios** of your inputs, persisted
  in the browser.
- **Drag-and-drop import** of a filed Form 1040 PDF (2019–2025) to prefill income,
  filing status, tax year, and deduction — entirely client-side, with a review step
  before anything is applied. 2026 import support follows once 2026 returns
  can be filed, because the import is tested against real filed returns.
- **Light, dark, or system theme**, from the shared paper-and-ink styling.

Estimates for education, not tax advice. Federal only. Figures depend on the
selected year — for example, 2026 per IRS Rev. Proc. 2025-32 and 2025 per IRS Rev. Proc. 2024-40
with the OBBBA standard deductions. NIIT / Additional Medicare thresholds are statutory.

## Stack

Vite + React + TypeScript, Tailwind with the shared [`ledger-kit`](https://github.com/agrberg/ledger-kit)
paper-and-ink styling, Vitest, and Playwright. Static build — no backend. Inputs, saved
scenarios, and the theme choice persist to `localStorage`.

## Getting started

Prerequisites: Node.js and npm, at the Node version in `.tool-versions` (also `engines` in `package.json`).

```bash
git clone <repo-url>
cd tax-visualizer
npm install
npm run dev
```

The dev server prints a URL. Note it includes the base path:
`http://localhost:5173/tax-visualizer/` (see the base-path note under Deploy).

## Scripts

```bash
npm run dev           # dev server with hot reload
npm run test          # unit and component tests (Vitest)
npm run lint          # oxlint
npm run format        # Prettier — write formatting fixes
npm run format:check  # Prettier — check only, no writes (used in CI)
npm run build         # type-check + production build to dist/
npm run preview       # serve the built dist/ locally — smoke-test before deploying
npm run e2e           # Playwright smoke tests against the built site
npm run e2e:a11y      # informational axe accessibility scan, light and dark
npm run check         # format:check, lint, build, and test — what CI runs besides e2e
npm run all           # check, then e2e and e2e:a11y
```

This repo has one commit that's a repo-wide Prettier reformat, listed in `.git-blame-ignore-revs`.
Run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once locally so `git blame` skips
over it and attributes lines to their real last author.

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` builds and deploys on push to `main`.

1. Push this repo to GitHub.
2. In repo Settings → Pages, set **Source: GitHub Actions**.
3. The site publishes at `https://<user>.github.io/tax-visualizer/`.

The Vite `base` in `vite.config.ts` is `/tax-visualizer/` for a project page.
Change it to `/` if you deploy to a custom domain or a `user.github.io` root.

## Where things live

- `ledger-tax` (a git dependency; its `src/tax/`) — the pure tax engine. `calculate.ts` (`calculateTax`) orchestrates focused
  modules for classification, deductions, bracket math, surcharges, marginal cost, and
  per-source attribution; `years/` holds the per-year tables and registry (where each figure comes from:
  [`docs/sources.md`](https://github.com/agrberg/ledger-tax/blob/main/docs/sources.md); adding a year:
  [Add a tax year](https://github.com/agrberg/ledger-tax#add-a-tax-year)). The module-by-module map is in
  [`ARCHITECTURE.md`](ARCHITECTURE.md).
- `src/components/` — the income form, the two towers, the marginal next-dollar view, the
  income/tax composition views, surcharge indicators, the overall breakdown, the share-link
  button, and the saved-scenarios panel.
- `src/components/ui/` — the radix `Select` and `Popover` wrappers, styled with `ledger-kit` classes. Dialogs use
  `ledger-kit`'s `Modal`.
- `src/index.css` — imports Tailwind and `ledger-kit`, adds the per-theme
  `--color-src-*` income-source colors (`src/sourceColors.test.ts` checks each is at
  least 3:1 on both paper tones) and the radix `Select` styling.
- `src/storage.ts`, `src/shareLink.ts` — `localStorage` persistence for the input and for named
  **scenarios** (the `ScenarioManager` UI comes from `ledger-kit`), and the URL-hash share-link codec.
- `src/import/` — the Form 1040 PDF import pipeline (`parse1040.ts` entry point)
  and `src/components/ImportReturn.tsx`, the drop-zone + review-modal UI. `src/import/fixtures/` holds
  demo 2019 and 2025 1040 PDFs that `src/import/fixtures.test.ts` parses through the real pdf.js and
  that the import card links to, so visitors can download one and drop it back in.
- `e2e/` — Playwright smoke and axe tests, with a synthetic 1040 PDF generator.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the data flow and module map, with
diagrams.
