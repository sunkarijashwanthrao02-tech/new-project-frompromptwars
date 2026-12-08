import type { AppState, AuditEntry, Recommendation } from '../types/domain';
import type { Action } from './actions';
import type { Medicine } from '../types/domain';
import { applyTransfer, simulateNextDay } from '../engine/simulate';
import { keyFor } from '../utils/format';
import { createSeedData } from '../engine/seed';

const now = (): string => new Date().toISOString();
const withUndo = (state: AppState, next: AppState): AppState => ({ ...next, undoState: { ...state, undoState: undefined } });
const medicineIdOf = (recommendation: Recommendation): Recommendation['medicineId'] => recommendation.medicineId;

/** Applies a user action to the durable demo state and recomputes from the next version. */
export const createReducer = (medicines: Medicine[]) => (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'APPROVE_RECOMMENDATION': {
      const { recommendation, quantity } = action;
      const medicineId = medicineIdOf(recommendation);
      const recipientKey = keyFor(recommendation.facilityId, medicineId);
      const donorKey = recommendation.donorFacilityId ? keyFor(recommendation.donorFacilityId, medicineId) : null;
      const beforeTo = (state.inventory[recipientKey] ?? []).reduce((sum, batch) => sum + batch.units, 0);
      let nextInventory = state.inventory;
      let beforeFrom: number | undefined;
      let afterFrom: number | undefined;
      if (recommendation.donorFacilityId && donorKey) {
        beforeFrom = (state.inventory[donorKey] ?? []).reduce((sum, batch) => sum + batch.units, 0);
        nextInventory = applyTransfer(state, recommendation.donorFacilityId, recommendation.facilityId, medicineId, recommendation.batchIds, quantity, state.today).inventory;
        afterFrom = (nextInventory[donorKey] ?? []).reduce((sum, batch) => sum + batch.units, 0);
      } else nextInventory = state.inventory;
      const afterTo = (nextInventory[recipientKey] ?? []).reduce((sum, batch) => sum + batch.units, 0);
      const entry: AuditEntry = { id: `audit-${state.version}-${recommendation.id}`, timestamp: now(), user: 'Demo Pharmacist', action: 'Approved', medicineId, facilityId: recommendation.facilityId, donorFacilityId: recommendation.donorFacilityId, batchIds: recommendation.batchIds, quantity, beforeFrom, afterFrom, beforeTo, afterTo, reason: recommendation.type === 'PROCUREMENT' ? 'Procurement approved' : 'Transfer approved' };
      const pendingInbound = recommendation.donorFacilityId ? state.pendingInbound : { ...state.pendingInbound, [recipientKey]: (state.pendingInbound[recipientKey] ?? 0) + quantity };
      return withUndo(state, { ...state, inventory: nextInventory, pendingInbound, audit: [entry, ...state.audit], version: state.version + 1 });
    }
    case 'REJECT_RECOMMENDATION': {
      const entry: AuditEntry = { id: `audit-${state.version}-${action.recommendation.id}`, timestamp: now(), user: 'Demo Pharmacist', action: 'Rejected', medicineId: action.recommendation.medicineId, facilityId: action.recommendation.facilityId, donorFacilityId: action.recommendation.donorFacilityId, batchIds: action.recommendation.batchIds, quantity: action.recommendation.quantity, beforeTo: 0, afterTo: 0, reason: action.reason, note: action.note };
      return withUndo(state, { ...state, audit: [entry, ...state.audit], version: state.version + 1 });
    }
    case 'SIMULATE_DAY': {
      const result = simulateNextDay(state, medicines);
      return withUndo(state, result.state);
    }
    case 'RESET': return { ...createSeedData().state, version: state.version + 1 };
    case 'UNDO_LAST': return state.undoState ? { ...state.undoState, undoState: undefined, version: state.version + 1 } : state;
    default: return state;
  }
};
