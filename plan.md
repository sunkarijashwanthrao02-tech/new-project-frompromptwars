# MedPulse AI implementation plan

## Approach
Build a client-only Vite + React 18 + TypeScript dashboard with deterministic synthetic healthcare inventory. Pure modules under `src/engine` own forecast, stock risk, expiry FEFO, transfer matching, procurement and explanations. A single reducer persists inventory, approvals, audit entries and simulated date to localStorage. The UI is a responsive operations cockpit with Overview, Medicine Detail, Recommendations and Audit views.

## Design
- Style: clinical operations cockpit with calm slate surfaces, teal action accents and navy hierarchy.
- Core principles: dense but breathable, decisions before decoration, status never relies on color alone, and every AI suggestion exposes its math.
- Color philosophy: deep teal signals action and trust; navy anchors operational context; amber/crimson/violet distinguish urgency without relying on color alone.
- Layout paradigm: persistent narrow rail plus an offset content workspace; KPIs and the heatmap establish the network state before drill-down panels.
- Signature elements: teal pulse mark, thin status bars, and rounded recommendation cards with a left urgency rail.
- Interaction: approvals feel deliberate, reversible and logged; the simulation bar stays in reach while the main workspace changes.
- Animation: short opacity/translate transitions only, with reduced-motion support.
- Typography: Inter/system sans for a compact clinical interface with tabular numerals for metrics.
- Brand essence: “Move the right medicine before it becomes a crisis.” Practical, transparent, composed.
- Brand voice: concise and evidence-led. Example: “City General crosses its reorder horizon in 3.1 days.”
- Wordmark: pulse line embedded in a rounded square beside the MedPulse name.
- Signature brand color: #0F766E teal.

## Project structure
`src/engine` contains pure business logic; `src/state` owns the reducer and persistence; `src/types` contains domain contracts; `src/features` contains each screen; `src/components` contains reusable UI; `src/hooks` contains engine/toast/undo helpers; `src/config` centralizes tunable parameters; `src/utils` contains dates, formatters and CSV export.

## Serving
Vite serves the client at port 3000. No server, API key, external request or database is required.
