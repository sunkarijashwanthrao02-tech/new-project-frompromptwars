import { COLD_CHAIN_MAX_MINUTES, DONOR_BURN_BUFFER_DAYS, TRANSFER_SCORE_WEIGHTS } from '../config/params';
import type { Batch, CellMetrics, FacilityId, Medicine, NetworkRoute } from '../types/domain';
import { calculateExpiryRisk } from './risk';
import type { ForecastResult } from './forecast';

export interface DonorCandidate { facilityId: FacilityId; transferable: number; score: number; wasteAvoided: number; needCovered: number; distanceScore: number; route: NetworkRoute; batchIds: string[]; }

/** Resolves an ordered network route, returning null when facilities are not connected. */
export const routeBetween = (routes: NetworkRoute[], from: FacilityId, to: FacilityId): NetworkRoute | null => routes.find((route) => route.from === from && route.to === to) ?? null;

/** Returns the minimum units a donor must keep to preserve its own buffer. */
export const donorKeepUnits = (donorBurnRate: number, reorderThreshold: number): number => Math.max(DONOR_BURN_BUFFER_DAYS * donorBurnRate, reorderThreshold);

/** Checks whether a batch can be used at the recipient before expiry, after transit. */
export const isUsableBeforeExpiry = (batch: Batch, recipientBurnRate: number, today: number, transitMinutes: number): boolean => {
  const transitDays = Math.max(0.25, transitMinutes / 1440);
  const usableDays = Math.max(0, batch.expiryDay - today - transitDays);
  return batch.units <= recipientBurnRate * usableDays || batch.units <= 1;
};

/** Builds a scored donor candidate while enforcing cold-chain, buffer and FEFO usability rules. */
export const buildDonorCandidate = (donor: CellMetrics, donorBatches: Batch[], recipient: CellMetrics, medicine: Medicine, donorForecast: ForecastResult, route: NetworkRoute, today: number): DonorCandidate | null => {
  if (medicine.coldChain && route.minutes > COLD_CHAIN_MAX_MINUTES) return null;
  const keep = donorKeepUnits(donor.burnRate, medicine.reorderThreshold);
  const transferable = Math.max(0, Math.floor(donor.onHand - keep));
  if (transferable <= 0) return null;
  const usableBatches = donorBatches.filter((batch) => batch.expiryDay > today && isUsableBeforeExpiry(batch, recipient.burnRate, today, route.minutes)).sort((a, b) => a.expiryDay - b.expiryDay);
  const batchIds: string[] = [];
  let units = 0;
  for (const batch of usableBatches) {
    if (units >= transferable) break;
    batchIds.push(batch.id);
    units += Math.min(batch.units, transferable - units);
  }
  if (units <= 0) return null;
  const expiry = calculateExpiryRisk(donorBatches, today, donorForecast, medicine.unitCost);
  const wasteAvoided = Math.min(units, expiry.atRiskUnits);
  const needCovered = Math.min(units, recipient.need);
  const score = TRANSFER_SCORE_WEIGHTS.wasteAvoided * wasteAvoided / Math.max(1, recipient.need) + TRANSFER_SCORE_WEIGHTS.needCovered * needCovered / Math.max(1, recipient.need) + TRANSFER_SCORE_WEIGHTS.distance * (1 - route.km / 25);
  return { facilityId: donor.facilityId, transferable: units, score, wasteAvoided, needCovered, distanceScore: 1 - route.km / 25, route, batchIds };
};
