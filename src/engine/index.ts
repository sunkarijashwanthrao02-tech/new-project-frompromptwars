import { keyFor } from '../utils/format';
import type { EngineResult, Facility, Medicine, AppState, Recommendation, CellMetrics } from '../types/domain';
import { forecastDemand } from './forecast';
import { calculateCellMetrics } from './risk';
import { buildDonorCandidate, routeBetween } from './matching';
import { calculateProcurement } from './procurement';
import { explainRecommendation } from './explain';

/** Runs every pure engine stage once for the current reducer state. */
export const runEngine = (state: AppState, facilities: Facility[], medicines: Medicine[], routes: Parameters<typeof routeBetween>[0]): EngineResult => {
  const cells: CellMetrics[] = [];
  const forecasts: EngineResult['forecasts'] = {};
  facilities.forEach((facility) => medicines.forEach((medicine) => {
    const key = keyFor(facility.id, medicine.id);
    const result = forecastDemand(state.history[key] ?? []);
    forecasts[key] = result.points;
    cells.push(calculateCellMetrics(facility.id, medicine, state.inventory[key] ?? [], state.today, result, state.pendingInbound[key] ?? 0));
  }));
  const recommendations: Recommendation[] = [];
  const reserved: Record<string, number> = {};
  cells.filter((cell) => cell.status !== 'HEALTHY').sort((a, b) => (a.daysOfStock - b.daysOfStock)).forEach((recipient) => {
    const medicine = medicines.find((item) => item.id === recipient.medicineId);
    if (!medicine || recipient.need <= 0) return;
    const donorCandidates = facilities.filter((facility) => facility.id !== recipient.facilityId).map((facility) => {
      const donor = cells.find((cell) => cell.facilityId === facility.id && cell.medicineId === recipient.medicineId);
      if (!donor) return null;
      const donorKey = keyFor(facility.id, recipient.medicineId);
      const batches = (state.inventory[donorKey] ?? []).map((batch) => ({ ...batch, units: Math.max(0, batch.units - (reserved[batch.id] ?? 0)) }));
      const route = routeBetween(routes, facility.id, recipient.facilityId);
      if (!route) return null;
      const donorForecast = forecastDemand(state.history[donorKey] ?? []);
      return buildDonorCandidate(donor, batches, recipient, medicine, donorForecast, route, state.today);
    }).filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== null).sort((a, b) => b.score - a.score);
    const best = donorCandidates[0];
    if (best) {
      const quantity = Math.min(recipient.need, best.transferable);
      best.batchIds.forEach((batchId) => { reserved[batchId] = (reserved[batchId] ?? 0) + quantity; });
      const donor = cells.find((cell) => cell.facilityId === best.facilityId && cell.medicineId === recipient.medicineId) ?? null;
      const recommendation: Recommendation = { id: `transfer-${recipient.facilityId}-${recipient.medicineId}`, type: quantity < recipient.need ? 'SPLIT' : 'TRANSFER', facilityId: recipient.facilityId, medicineId: recipient.medicineId, donorFacilityId: best.facilityId, quantity, maxQuantity: quantity, batchIds: best.batchIds, transitKm: best.route.km, transitMinutes: best.route.minutes, urgency: recipient.status, daysToStockout: recipient.stockoutDay ? recipient.stockoutDay - state.today : null, confidence: recipient.confidence, reasoning: '', whyNot: 'Other facilities are below their own buffer or cannot pass recipient usability checks.' };
      recommendation.reasoning = explainRecommendation(recommendation, recipient, donor, medicine, facilities, state.today);
      recommendations.push(recommendation);
      if (quantity < recipient.need) addProcurement(recommendations, recipient, medicine, state.today, quantity, facilities);
    } else addProcurement(recommendations, recipient, medicine, state.today, 0, facilities);
  });
  const totalAtRiskUnits = cells.reduce((sum, cell) => sum + cell.nearExpiryUnits, 0);
  const totalAtRiskValue = cells.reduce((sum, cell) => sum + cell.nearExpiryValue, 0);
  return { cells, forecasts, recommendations: recommendations.sort((a, b) => urgencyValue(b.urgency) - urgencyValue(a.urgency) || (a.daysToStockout ?? 999) - (b.daysToStockout ?? 999)), totalAtRiskUnits, totalAtRiskValue, predictedStockouts: cells.filter((cell) => cell.stockoutDay !== null && (cell.stockoutDay - state.today) <= 7).length, activeAlerts: cells.filter((cell) => cell.status !== 'HEALTHY').length + cells.filter((cell) => cell.nearExpiryUnits > 0).length };
};

const urgencyValue = (status: CellMetrics['status']): number => status === 'CRITICAL' ? 3 : status === 'LOW' ? 2 : 1;
const addProcurement = (recommendations: Recommendation[], cell: CellMetrics, medicine: Medicine, today: number, alreadyCovered: number, facilities: Facility[]): void => {
  const procurement = calculateProcurement(cell, medicine, today);
  if (procurement.quantity <= 0) return;
  const recommendation: Recommendation = { id: `procurement-${cell.facilityId}-${cell.medicineId}-${alreadyCovered}`, type: 'PROCUREMENT', facilityId: cell.facilityId, medicineId: cell.medicineId, quantity: procurement.quantity, maxQuantity: procurement.quantity, batchIds: [], urgency: cell.status, daysToStockout: cell.stockoutDay ? cell.stockoutDay - today : null, confidence: cell.confidence, reasoning: '', whyNot: `${facilities.filter((facility) => facility.id !== cell.facilityId).map((facility) => facility.name).slice(0, 2).join(' and ')} do not have releasable surplus after their own buffer.`, poQty: procurement.quantity, expectedArrivalDay: procurement.expectedArrivalDay, emergency: procurement.emergency };
  recommendation.reasoning = explainRecommendation(recommendation, cell, null, medicine, facilities, today);
  recommendations.push(recommendation);
};
