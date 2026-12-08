import type { CellMetrics, EngineResult, FacilityId, MedicineId } from '../types/domain';

export const selectCell = (engine: EngineResult, facilityId: FacilityId, medicineId: MedicineId): CellMetrics | undefined => engine.cells.find((cell) => cell.facilityId === facilityId && cell.medicineId === medicineId);
export const selectRecommendationCount = (engine: EngineResult): number => engine.recommendations.length;
