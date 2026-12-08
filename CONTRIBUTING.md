# Contributing

Install Node 20 or newer, run `npm install`, and use `npm run dev` for local development. Keep business logic in the pure modules under `src/engine`, keep UI state changes in the reducer, and run `npm run verify` before opening a change. Changes should preserve the deterministic day 61 scenario and keep every displayed number derived from engine output.
