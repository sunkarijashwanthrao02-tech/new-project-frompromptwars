import type { AppState, Batch, FacilityId, Medicine, AuditEntry } from '../types/domain';
import { keyFor } from '../utils/format';

export interface SimulationResult { state: AppState; waste: AuditEntry[]; }

const consumeBatches = (batches: Batch[], demand: number, today: number): { batches: Batch[]; consumed: number } => {
  let remaining = demand;
  const sorted = [...batches].filter((batch) => batch.expiryDay > today).sort((a, b) => a.expiryDay - b.expiryDay);
  const next = sorted.map((batch) => {
    const used = Math.min(batch.units, remaining);
    remaining -= used;
    return { ...batch, units: batch.units - used };
  }).filter((batch) => batch.units > 0);
  return { batches: next, consumed: demand - remaining };
};

/** Simulates one day of consumption across every facility and medicine with FEFO expiry handling. */
export const simulateNextDay = (state: AppState, medicines: Medicine[]): SimulationResult => {
  const nextInventory: Record<string, Batch[]> = {};
  const waste: AuditEntry[] = [];
  Object.entries(state.inventory).forEach(([key, batches]) => {
    const medicineId = key.split('__')[1] as Medicine['id'];
    const medicine = medicines.find((item) => item.id === medicineId);
    if (!medicine) { nextInventory[key] = batches; return; }
    const history = state.history[key] ?? [medicine.baseRate];
    const demand = history[(state.today - 1) % history.length] ?? medicine.baseRate;
    const consumed = consumeBatches(batches, demand, state.today);
    const expired = batches.filter((batch) => batch.expiryDay <= state.today && batch.units > 0);
    expired.forEach((batch) => waste.push({ id: `waste-${state.today}-${batch.id}`, timestamp: new Date().toISOString(), user: 'Demo Pharmacist', action: 'Wasted', medicineId: batch.medicineId, facilityId: batch.facilityId, batchIds: [batch.id], quantity: batch.units, beforeTo: batch.units, afterTo: 0, reason: `Expired on day ${batch.expiryDay}` }));
    nextInventory[key] = consumed.batches;
  });
  return { state: { ...state, today: state.today + 1, inventory: nextInventory, audit: [...waste, ...state.audit], version: state.version + 1 }, waste };
};

/** Moves approved units from donor batches to a new recipient batch using FEFO order. */
export const applyTransfer = (state: AppState, donorFacilityId: FacilityId, recipientFacilityId: FacilityId, medicineId: Medicine['id'], batchIds: string[], quantity: number, today: number): { inventory: Record<string, Batch[]>; movedBatches: string[] } => {
  const donorKey = keyFor(donorFacilityId, medicineId);
  const recipientKey = keyFor(recipientFacilityId, medicineId);
  const donorBatches = [...(state.inventory[donorKey] ?? [])].sort((a, b) => a.expiryDay - b.expiryDay);
  let remaining = quantity;
  const moved: Batch[] = [];
  const updatedDonor = donorBatches.map((batch) => {
    if (!batchIds.includes(batch.id) || remaining <= 0 || batch.expiryDay <= today) return batch;
    const take = Math.min(batch.units, remaining);
    remaining -= take;
    moved.push({ ...batch, id: `${batch.id}-move-${today}`, facilityId: recipientFacilityId, units: take });
    return { ...batch, units: batch.units - take };
  }).filter((batch) => batch.units > 0);
  return { inventory: { ...state.inventory, [donorKey]: updatedDonor, [recipientKey]: [...(state.inventory[recipientKey] ?? []), ...moved] }, movedBatches: moved.map((batch) => batch.batchNo) };
};
