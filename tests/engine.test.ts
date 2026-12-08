import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createSeedData } from '../src/engine/seed';
import { runEngine } from '../src/engine';
import { buildDonorCandidate, donorKeepUnits, isUsableBeforeExpiry } from '../src/engine/matching';
import { calculateProcurement } from '../src/engine/procurement';
import { calculateExpiryRisk } from '../src/engine/risk';
import { forecastDemand } from '../src/engine/forecast';
import { escapeCsvCell, validateQuantity } from '../src/utils/validation';
import { createReducer } from '../src/state/reducer';
import { loadState, saveState } from '../src/state/persistence';
import type { Batch, CellMetrics } from '../src/types/domain';

const seed = createSeedData();
const engine = runEngine(seed.state, seed.facilities, seed.medicines, seed.routes);
const cell = (facilityId: string, medicineId: string): CellMetrics | undefined => engine.cells.find((item) => item.facilityId === facilityId && item.medicineId === medicineId);

describe('MedPulse demo alignment', () => {
  it('keeps the two City General stockout scenarios critical', () => {
    expect(cell('city-general', 'ceftriaxone')?.status).toBe('CRITICAL');
    expect(cell('city-general', 'insulin-glargine')?.status).toBe('CRITICAL');
  });
  it('shows near-expiry surplus at Metro North and Riverside', () => {
    expect(cell('metro-north', 'ceftriaxone')?.nearExpiryUnits).toBeGreaterThan(0);
    expect(cell('riverside', 'insulin-glargine')?.nearExpiryUnits).toBeGreaterThan(0);
  });
  it('creates procurement fallback for Eastside adrenaline', () => {
    expect(engine.recommendations.some((item) => item.type === 'PROCUREMENT' && item.facilityId === 'eastside' && item.medicineId === 'adrenaline')).toBe(true);
  });
});

describe('pure engine rules', () => {
  it('uses a ten-day donor burn buffer or reorder threshold', () => expect(donorKeepUnits(3, 50)).toBe(50));
  it('rejects stock that cannot be consumed before expiry', () => { const batch: Batch = { id: 'b', batchNo: 'B-1', facilityId: 'metro-north', medicineId: 'ceftriaxone', units: 100, expiryDay: 70 }; expect(isUsableBeforeExpiry(batch, 1, 61, 15)).toBe(false); });
  it('rounds procurement to pack size', () => { const item = seed.medicines.find((medicine) => medicine.id === 'ceftriaxone'); const metrics = cell('city-general', 'ceftriaxone'); if (!item || !metrics) throw new Error('fixture missing'); expect(calculateProcurement({ ...metrics, onHand: 0 }, item, 61).quantity % item.packSize).toBe(0); });
  it('returns bounded expiry values using FEFO', () => { const item = seed.medicines[0]; if (!item) throw new Error('fixture missing'); const forecast = forecastDemand([2, 2, 2, 2, 2, 2, 2]); const result = calculateExpiryRisk([{ id: 'b', batchNo: 'B', facilityId: 'riverside', medicineId: item.id, units: 100, expiryDay: 70 }], 61, forecast, item.unitCost); expect(result.atRiskUnits).toBeGreaterThanOrEqual(0); expect(result.atRiskUnits).toBeLessThanOrEqual(100); });
  it('escapes CSV formula prefixes and quotes', () => { expect(escapeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"'); expect(escapeCsvCell('a,"b')).toBe('"a,""b"'); });
  it('validates quantity edge cases', () => { expect(validateQuantity('0', 20).valid).toBe(false); expect(validateQuantity('-2', 20).valid).toBe(false); expect(validateQuantity('1.2', 20).valid).toBe(false); expect(validateQuantity('21', 20).valid).toBe(false); expect(validateQuantity('10', 20).valid).toBe(true); });
});

describe('reducer actions', () => {
  it('approves a transfer and creates an audit entry', () => { const reducer = createReducer(seed.medicines); const recommendation = engine.recommendations.find((item) => item.type === 'TRANSFER' || item.type === 'SPLIT'); if (!recommendation) throw new Error('transfer fixture missing'); const next = reducer(seed.state, { type: 'APPROVE_RECOMMENDATION', recommendation, quantity: Math.min(1, recommendation.quantity) }); expect(next.audit[0]?.action).toBe('Approved'); expect(next.version).toBeGreaterThan(seed.state.version); });
  it('resets to the seeded day 61 state', () => { const reducer = createReducer(seed.medicines); const changed = reducer({ ...seed.state, today: 77 }, { type: 'RESET' }); expect(changed.today).toBe(61); expect(changed.audit).toHaveLength(0); });
  it('logs rejection reason and supports undo', () => { const reducer = createReducer(seed.medicines); const recommendation = engine.recommendations[0]; if (!recommendation) throw new Error('recommendation fixture missing'); const rejected = reducer(seed.state, { type: 'REJECT_RECOMMENDATION', recommendation, reason: 'Forecast changed', note: 'Recheck tomorrow' }); expect(rejected.audit[0]?.reason).toBe('Forecast changed'); const undone = reducer(rejected, { type: 'UNDO_LAST' }); expect(undone.audit).toHaveLength(0); });
  it('simulates next day and advances the date', () => { const reducer = createReducer(seed.medicines); const next = reducer(seed.state, { type: 'SIMULATE_DAY' }); expect(next.today).toBe(62); });
});

describe('alignment and evidence checks', () => {
  it('computes overview KPI counts from engine cells', () => { const activeAlerts = engine.cells.filter((item) => item.status !== 'HEALTHY').length + engine.cells.filter((item) => item.nearExpiryUnits > 0).length; expect(engine.activeAlerts).toBe(activeAlerts); expect(engine.predictedStockouts).toBe(engine.cells.filter((item) => item.stockoutDay !== null && (item.stockoutDay - seed.state.today) <= 7).length); });
  it('enforces the cold-chain 30-minute route rule', () => { const donor = cell('eastside', 'insulin-glargine'); const recipient = cell('city-general', 'insulin-glargine'); const medicine = seed.medicines.find((item) => item.id === 'insulin-glargine'); const route = seed.routes.find((item) => item.from === 'eastside' && item.to === 'city-general'); const batches = seed.state.inventory['eastside__insulin-glargine'] ?? []; const donorHistory = seed.state.history['eastside__insulin-glargine'] ?? []; if (!donor || !recipient || !medicine || !route) throw new Error('cold-chain fixture missing'); expect(buildDonorCandidate(donor, batches, recipient, medicine, forecastDemand(donorHistory), route, seed.state.today)).toBeNull(); });
  it('prevents double allocation of a donor batch', () => { const allocations = engine.recommendations.filter((item) => item.donorFacilityId).flatMap((item) => item.batchIds); expect(new Set(allocations).size).toBe(allocations.length); });
  it('builds explainable reasoning with why not others', () => { expect(engine.recommendations.every((item) => item.whyNot.length > 0)).toBe(true); });
  it('keeps status labels accessible in the overview source', () => { const source = readFileSync(new URL('../src/features/overview/Overview.tsx', import.meta.url), 'utf8'); expect(source).toContain('aria-label'); expect(source).toContain('StatusBadge'); });
  it('runs the full demo engine under 50ms', () => { const start = performance.now(); runEngine(seed.state, seed.facilities, seed.medicines, seed.routes); const elapsed = performance.now() - start; process.stdout.write(`engine-ms=${elapsed.toFixed(2)}\n`); expect(elapsed).toBeLessThan(50); });
  it('persists valid state and rejects malformed localStorage', () => { const store = new Map<string, string>(); Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); }, removeItem: (key: string) => { store.delete(key); } } } }); saveState(seed.state); expect(loadState()?.today).toBe(61); store.set('medpulse-ai-state-v1', '{bad json'); expect(loadState()).toBeNull(); });
});
