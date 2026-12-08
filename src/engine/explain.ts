import type { CellMetrics, Facility, Medicine, Recommendation } from '../types/domain';
import { formatDay, formatNumber } from '../utils/format';

/** Builds an evidence-linked explanation for a recommendation without using an LLM. */
export const explainRecommendation = (recommendation: Recommendation, recipient: CellMetrics, donor: CellMetrics | null, medicine: Medicine, facilities: Facility[], today: number): string => {
  const to = facilities.find((facility) => facility.id === recipient.facilityId)?.name ?? recipient.facilityId;
  if (recommendation.type === 'PROCUREMENT') {
    const arrival = recommendation.expectedArrivalDay ? formatDay(recommendation.expectedArrivalDay) : 'the expected lead-time date';
    return `${to} has ${formatNumber(recipient.daysOfStock, 1)} days of ${medicine.name} at ${formatNumber(recipient.burnRate, 1)} ${medicine.unit}s/day, below the ${medicine.leadTime}-day supplier lead time. Order ${recommendation.quantity} units in ${medicine.packSize}-unit packs; expected arrival is ${arrival}${recommendation.emergency ? ', after projected stockout, so expedite / emergency order is advised' : ''}.`;
  }
  const from = facilities.find((facility) => facility.id === recommendation.donorFacilityId)?.name ?? 'the donor facility';
  const stockout = recipient.stockoutDay ? formatDay(recipient.stockoutDay) : 'the reorder horizon';
  const keepDays = donor ? donor.daysOfStock - recommendation.quantity / Math.max(0.1, donor.burnRate) : 0;
  return `Transfer ${recommendation.quantity} units of ${medicine.name} from ${from} to ${to} (${recommendation.transitKm} km, ~${recommendation.transitMinutes} min). ${to} has ${formatNumber(recipient.daysOfStock, 1)} days of stock at ${formatNumber(recipient.burnRate, 1)} ${medicine.unit}s/day, below the ${medicine.leadTime}-day lead time, and would run out around ${stockout}. ${from} can release near-expiry stock while keeping about ${formatNumber(keepDays, 1)} days of cover. ${medicine.coldChain ? 'Cold-chain rule: this route is within the 30-minute limit. ' : ''}The recipient can use the selected batch before expiry. Forecast confidence: ${recipient.confidence} (MAPE ${formatNumber(recipient.mape, 0)}%). As of ${formatDay(today)}.`;
};
