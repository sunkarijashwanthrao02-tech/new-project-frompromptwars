# MedPulse AI

> Explainable healthcare supply-chain intelligence for finding stockouts, preventing expiry waste, and proposing auditable medicine transfers.

[![CI](https://img.shields.io/badge/CI-configured-blue)](.github/workflows/ci.yml)

**Live demo:** [Open MedPulse AI](https://8328-i9fytr1rq5yci3m25qbye-74d84eff.sg1.manus.computer/)

MedPulse AI is a client-side React demonstration using deterministic synthetic data. It forecasts demand, identifies stockout and FEFO expiry risk, ranks lateral transfers, falls back to procurement, and explains each recommendation before a pharmacist approves it. There is no backend, database, authentication, patient data, API key, or runtime network request.

## Screenshots

![Overview heatmap](docs/overview-heatmap.webp)

![Recommendation card with reasoning](docs/recommendations-reasoning.webp)

![Audit history](docs/audit-history.webp)

## What the app does

The Overview screen presents a heatmap for four facilities and ten medicines. Each cell exposes days of stock, status text, near-expiry exposure, and accessible labels. The lazy-loaded Medicine Detail screen charts historical demand, a 14-day Holt forecast, confidence information, projected stock, and batch-level FEFO risk.

Recommendations are sorted by urgency. Transfer cards show donor, recipient, quantity, batch IDs, distance, transit time, confidence, deterministic reasoning, and a “Why not others” explanation. Approval moves units and writes an audit entry. Modify Quantity validates whole numbers between 1 and the engine maximum. Reject requires a reason and optional note. The last action can be undone for ten seconds.

Simulation advances the day, consumes inventory using FEFO, expires past-date stock, moves approved transfers, and records waste. Reset restores the deterministic day-61 seed. Valid state is guarded and persisted in `localStorage`, so a refresh preserves approved actions.

## Architecture

```mermaid
flowchart LR
  S[Seed data] --> E[Pure engine]
  E --> F[Forecast]
  E --> R[Risk / FEFO]
  E --> M[Matching]
  E --> P[Procurement]
  E --> X[Explain]
  F --> RS[Reducer / state]
  R --> RS
  M --> RS
  P --> RS
  X --> RS
  RS --> O[Overview]
  RS --> D[Detail]
  RS --> C[Recommendations]
  RS --> A[Audit]
  RS --> G[Simulation]
  RS <--> L[(localStorage)]
```

`src/engine/` contains pure domain calculations. `src/state/` owns reducer actions, selectors, and guarded persistence. `src/features/` owns the product views. `src/components/` contains reusable presentation pieces, and `src/config/` centralizes tunable parameters.

## Tech stack

- React 18 and TypeScript strict mode
- Vite 6 with `@vitejs/plugin-react`
- Tailwind CSS and PostCSS
- Recharts for demand and forecast visualizations
- lucide-react for interface icons
- Vitest with V8 coverage and ESLint 9
- Client-only state with React reducer logic and guarded browser `localStorage`

## Project structure

```text
src/
├── components/       Reusable UI components and shared presentation.
├── config/            Tunable engine and interface parameters.
├── engine/            Seed data, forecasts, risk, FEFO, matching, procurement, explanations, and simulation.
├── features/          Overview, Detail, Recommendations, Audit, and Simulation views.
├── hooks/             Client hooks for engine access and toast state.
├── state/             App state types, actions, reducer, selectors, and persistence.
├── utils/             Formatting, input validation, and CSV export helpers.
├── App.tsx            Route/view composition and lazy imports.
└── main.tsx           React application entry point.

tests/                 Non-production engine, reducer, persistence, accessibility-source, and evidence tests.
docs/                  Product screenshots used by this README.
.github/workflows/     Continuous-integration workflow.
```

## KPI definitions

All KPI values are derived from the current engine cells and reducer state:

| KPI | Definition |
|---|---|
| Critical | Count of facility-medicine cells whose days of stock are below supplier lead time. |
| Low | Count of cells below lead time plus safety days, or below reorder threshold, excluding Critical cells. |
| Near expiry | Count of cells with units at risk within the 30-day expiry window. |
| Units at risk | FEFO allocation units that remain after projected demand through a batch expiry date. |
| Units saved from expiry | `min(transferable at-risk units, units needed by recipients before expiry)` for approved or proposed transfer opportunities; the UI derives the displayed total from engine recommendation cells. |
| Value at risk | `at-risk units × unit cost`. |
| Forecast confidence | High when MAPE is below 15%, Medium below 30%, otherwise Low. |

The seed date is day 61, with demand history covering days 1–60. Forecasting uses rolling means and Holt linear smoothing with α = 0.4 and β = 0.2. Matching keeps a donor buffer of `max(10 × donor burn rate, reorder threshold)` and enforces the cold-chain route limit of 30 minutes or less.

## Requirement traceability

Every source and test name below exists in this repository. Test names are quoted exactly as reported by Vitest.

| Requirement | Implemented behavior | Source | Test evidence |
|---|---|---|---|
| Two City General stockouts | Critical heatmap cells and urgent recommendations | `src/engine/seed.ts`, `src/engine/risk.ts` | `keeps the two City General stockout scenarios critical` |
| Near-expiry surpluses | FEFO exposure and transfer candidates | `src/engine/risk.ts`, `src/engine/matching.ts` | `shows near-expiry surplus at Metro North and Riverside` |
| Eastside procurement fallback | Procurement recommendation when transfer is unavailable | `src/engine/procurement.ts`, `src/engine/index.ts` | `creates procurement fallback for Eastside adrenaline` |
| Donor buffer and reorder threshold | Donor eligibility protects local coverage | `src/engine/matching.ts` | `uses a ten-day donor burn buffer or reorder threshold` |
| Recipient usability before expiry | Route and expiry filtering | `src/engine/matching.ts` | `rejects stock that cannot be consumed before expiry` |
| FEFO expiry handling | Earliest-expiring batches are consumed first | `src/engine/risk.ts`, `src/engine/simulate.ts` | `returns bounded expiry values using FEFO` |
| Procurement pack size | Purchase quantities round up to pack size | `src/engine/procurement.ts` | `rounds procurement to pack size` |
| KPIs | Overview counts are derived from engine cells | `src/features/overview/Overview.tsx`, `src/engine/index.ts` | `computes overview KPI counts from engine cells` |
| Modify Quantity validation | Whole-number quantity is bounded by available recommendation quantity | `src/features/recommendations/Recommendations.tsx`, `src/utils/validation.ts` | `validates quantity edge cases` |
| Reject reason | Rejection records a reason and optional note | `src/features/recommendations/Recommendations.tsx`, `src/state/reducer.ts` | `logs rejection reason and supports undo` |
| Undo | Last state-changing action can be reversed within the undo window | `src/state/reducer.ts`, `src/features/simulation/SimulationBar.tsx` | `logs rejection reason and supports undo` |
| Simulate next day | Date advances and inventory is consumed/expired | `src/engine/simulate.ts`, `src/state/reducer.ts` | `simulates next day and advances the date` |
| localStorage persistence | Valid state round-trips; malformed state is rejected | `src/state/persistence.ts` | `persists valid state and rejects malformed localStorage` |
| Cold-chain 30-minute rule | Cold-chain transfers require a route no longer than 30 minutes | `src/engine/matching.ts` | `enforces the cold-chain 30-minute route rule` |
| No double allocation | A donor batch cannot be reserved twice | `src/engine/index.ts`, `src/engine/matching.ts` | `prevents double allocation of a donor batch` |
| Explainable reasoning with “Why not others” | Recommendations include deterministic rationale and rejected alternatives | `src/engine/explain.ts`, `src/features/recommendations/Recommendations.tsx` | `builds explainable reasoning with why not others` |
| Accessibility | Status text and accessible labels remain in the Overview source | `src/features/overview/Overview.tsx` | `keeps status labels accessible in the overview source` |
| Approval and audit | Approval updates inventory and appends an audit entry | `src/state/reducer.ts`, `src/features/audit/Audit.tsx` | `approves a transfer and creates an audit entry` |
| CSV safety | Formula prefixes and quotes are escaped for audit export | `src/utils/validation.ts`, `src/utils/csv.ts` | `escapes CSV formula prefixes and quotes` |

## Security

This is a synthetic, local-only demonstration. It stores no patient or production data and makes no runtime network requests. Browser persistence is guarded against malformed JSON and invalid state. CSV export escapes formula prefixes and quotes to reduce spreadsheet injection risk. The threat model and operational limitations are documented in [`SECURITY.md`](SECURITY.md); dependency audit findings are reported below and are not silently treated as resolved.

## Accessibility

The interface exposes text status labels alongside visual badges, uses accessible labels for heatmap cells and controls, and keeps action states understandable without relying only on color or icons. The current repository has source-level accessibility evidence, but it does not include an automated axe dependency or axe test suite.

## Efficiency and bundle strategy

The main engine is linear in facility-medicine cells, forecast history, and donor candidates. FEFO processing is linear in batches per cell; matching is linear in risky cells × candidate facilities; procurement is constant time per cell for the current rules. The implementation is intentionally in-memory and deterministic.

The production build uses React production output and explicit Rollup vendor chunking for React, React DOM, Recharts, and lucide-react. `Detail` and `Audit` are loaded through `React.lazy`; the current build therefore emits separate lazy chunks. The current build also emits a large vendor chunk, and Vite reports that it exceeds the default 500 kB warning threshold; this is documented rather than hidden. No web worker, server cache, backend computation, or runtime request batching is implemented.

## Testing strategy

`tests/engine.test.ts` contains 20 tests in one Vitest file covering:

- seeded scenario alignment and pure forecast/risk/matching/procurement rules;
- reducer approval, reset, rejection, undo, and simulation behavior;
- KPI derivation, persistence validation, cold-chain routing, no-double-allocation, and explanation evidence;
- accessibility source checks, CSV escaping, quantity validation, and an engine timing assertion.

`npm run verify` enforces ESLint with zero warnings, TypeScript typechecking, all Vitest tests, and a production build. The timing test enforces that the full demo engine runs below 50 ms. No global coverage threshold is configured. `npm run coverage` produces the V8 report but does not fail the build on a coverage percentage. There is no `dupcheck` script and no axe suite.

## Evaluation criteria evidence

The following values are from the final local runs after the explicit vendor-chunk configuration.

| Criterion | Evidence |
|---|---|
| Lint | `npm run lint` passed with zero warnings. |
| Typecheck | `npm run typecheck` passed. |
| Tests | 1 test file; 20 tests passed. |
| Dupcheck | Not configured; `npm run dupcheck` is not an available script. |
| Dependency audit | `npm audit --audit-level=high` reports 17 vulnerabilities: 2 low, 11 moderate, 1 high, and 3 critical; remediation would require dependency changes outside the current declared ranges. |
| Coverage: all files | 85.91% statements/lines, 73.19% branches, 78% functions. |
| Coverage: `engine` | 100% statements/lines/functions; 77.65% branches. |
| Coverage: `state` | 77.1% statements/lines, 53.65% branches, 83.33% functions. |
| Coverage: `utils` | 59.57% statements/lines, 84.61% branches, 41.66% functions. |
| Coverage: `hooks` | 0% statements/branches/functions; hooks are not exercised by the current tests. |
| Axe | Not configured; no axe dependency or automated axe test exists. |
| Engine runtime | `engine-ms=24.81` in the final coverage run; the test assertion remains below 50 ms. |
| Production bundle | `index.html` 0.90 kB / 0.49 kB gzip; CSS 28.11 kB / 7.02 kB gzip; app entry 37.98 kB / 12.96 kB gzip; vendor 574.84 kB / 162.40 kB gzip; Audit lazy chunk 4.19 kB / 1.60 kB gzip; Detail lazy chunk 6.70 kB / 2.30 kB gzip. |

The old README figures for 11 tests, 78.31% branches, and the former bundle breakdown were corrected. `dupcheck` and axe remain explicitly marked as not configured rather than presented as passing checks.

## Run locally

```bash
npm install
npm run dev
```

To run the full enforced check:

```bash
npm run verify
```

To generate the coverage report:

```bash
npm run coverage
```

The static production artifact is generated with `npm run build` in `dist/`. The managed preview used for the live demo is the URL at the top of this README. A production deployment should serve the generated static files with SPA fallback behavior if client-side routes are introduced; the current demo does not require a server API.

## Two-minute demo

Open Overview and point out the City General stockout cells, near-expiry badges, and Eastside procurement signal. Open Recommendations and expand the highest-urgency card to see the computed rationale and “Why not others” line. Try an invalid quantity, then approve a valid transfer. Open Audit & history to inspect the approval and export CSV. Press Simulate next day to advance the date, then use Reset demo data to restore the deterministic seed.

## License

MedPulse AI is released under the [MIT License](LICENSE).
