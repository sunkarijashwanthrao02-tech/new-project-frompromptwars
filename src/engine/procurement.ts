import { REVIEW_PERIOD_DAYS, SAFETY_DAYS } from '../config/params';
import type { CellMetrics, Medicine } from '../types/domain';

/** Calculates an order quantity that covers lead time, review period and safety stock, rounded to pack size. */
export const calculateProcurement = (cell: CellMetrics, medicine: Medicine, today: number): { quantity: number; expectedArrivalDay: number; emergency: boolean } => {
  const raw = Math.max(0, Math.ceil(cell.burnRate * (medicine.leadTime + REVIEW_PERIOD_DAYS + SAFETY_DAYS)) - cell.onHand - cell.pendingInbound);
  const quantity = raw === 0 ? 0 : Math.ceil(raw / medicine.packSize) * medicine.packSize;
  const expectedArrivalDay = today + medicine.leadTime;
  return { quantity, expectedArrivalDay, emergency: cell.stockoutDay !== null && expectedArrivalDay > cell.stockoutDay };
};
