import { NEAR_EXPIRY_WINDOW, SAFETY_DAYS } from '../config/params';
import type { Batch, CellMetrics, Medicine, RiskStatus } from '../types/domain';
import type { ForecastResult } from './forecast';

export interface ExpiryResult { atRiskUnits: number; atRiskValue: number; expiryFlags: number; }

/** Computes FEFO at-risk units by consuming forecast demand before each batch expiry. */
export const calculateExpiryRisk = (batches: Batch[], today: number, forecast: ForecastResult, unitCost: number): ExpiryResult => {
  const active = batches.filter((batch) => batch.expiryDay > today).sort((a, b) => a.expiryDay - b.expiryDay);
  let consumedDemand = 0;
  let atRiskUnits = 0;
  let expiryFlags = 0;
  active.forEach((batch) => {
    const daysUntilExpiry = batch.expiryDay - today;
    const demandThroughExpiry = forecast.burnRate * Math.max(0, daysUntilExpiry);
    const consumedBeforeExpiry = Math.min(batch.units, Math.max(0, demandThroughExpiry - consumedDemand));
    const remaining = Math.max(0, Math.round(batch.units - consumedBeforeExpiry));
    consumedDemand += consumedBeforeExpiry;
    if (remaining > 0 && daysUntilExpiry <= NEAR_EXPIRY_WINDOW) { atRiskUnits += remaining; expiryFlags += 1; }
  });
  return { atRiskUnits, atRiskValue: atRiskUnits * unitCost, expiryFlags };
};

/** Calculates status from days of stock, lead time and reorder threshold. */
export const calculateStatus = (daysOfStock: number, leadTime: number, onHand: number, reorderThreshold: number): RiskStatus => {
  if (daysOfStock < leadTime) return 'CRITICAL';
  if (daysOfStock < leadTime + SAFETY_DAYS || onHand < reorderThreshold) return 'LOW';
  return 'HEALTHY';
};

/** Finds the first projected day where cumulative forecast demand exceeds on-hand units. */
export const calculateStockoutDay = (forecast: ForecastResult, today: number, onHand: number): number | null => {
  let cumulative = 0;
  const future = forecast.points.filter((point) => point.forecast !== null);
  for (const point of future) {
    cumulative += point.forecast ?? 0;
    if (cumulative > onHand) return today + (point.day - (forecast.points.length - future.length));
  }
  return null;
};

/** Creates the computed metrics shown in the network heatmap for one cell. */
export const calculateCellMetrics = (facilityId: CellMetrics['facilityId'], medicine: Medicine, batches: Batch[], today: number, forecast: ForecastResult, pendingInbound: number): CellMetrics => {
  const onHand = batches.filter((batch) => batch.expiryDay > today).reduce((sum, batch) => sum + batch.units, 0);
  const daysOfStock = onHand / forecast.burnRate;
  const expiry = calculateExpiryRisk(batches, today, forecast, medicine.unitCost);
  const stockoutDay = calculateStockoutDay(forecast, today, onHand);
  return { facilityId, medicineId: medicine.id, onHand, burnRate: forecast.burnRate, avg7: forecast.avg7, avg14: forecast.avg14, daysOfStock, status: calculateStatus(daysOfStock, medicine.leadTime, onHand, medicine.reorderThreshold), stockoutDay, confidence: forecast.confidence, mape: forecast.mape, nearExpiryUnits: expiry.atRiskUnits, nearExpiryValue: expiry.atRiskValue, expiryFlags: expiry.expiryFlags, pendingInbound, need: Math.max(0, Math.ceil(forecast.burnRate * (medicine.leadTime + SAFETY_DAYS)) - onHand - pendingInbound) };
};
