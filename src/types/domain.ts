export type FacilityId = 'city-general' | 'metro-north' | 'riverside' | 'eastside';
export type MedicineId =
  | 'insulin-glargine'
  | 'amoxicillin'
  | 'ceftriaxone'
  | 'adrenaline'
  | 'paracetamol-iv'
  | 'salbutamol'
  | 'enoxaparin'
  | 'atorvastatin'
  | 'azithromycin'
  | 'ondansetron';
export type RiskStatus = 'HEALTHY' | 'LOW' | 'CRITICAL';
export type Criticality = 'Critical' | 'Essential';
export type Confidence = 'High' | 'Medium' | 'Low';
export type RecommendationType = 'TRANSFER' | 'PROCUREMENT' | 'SPLIT';
export type ActionType = 'Approved' | 'Rejected' | 'Modified' | 'Wasted';

export interface Facility {
  id: FacilityId;
  name: string;
  shortName: string;
  role: 'Hub' | 'Clinic';
  accent: string;
}

export interface Medicine {
  id: MedicineId;
  name: string;
  shortName: string;
  unit: string;
  unitCost: number;
  packSize: number;
  leadTime: number;
  reorderThreshold: number;
  criticality: Criticality;
  coldChain: boolean;
  baseRate: number;
}

export interface Batch {
  id: string;
  batchNo: string;
  facilityId: FacilityId;
  medicineId: MedicineId;
  units: number;
  expiryDay: number;
}

export interface NetworkRoute {
  from: FacilityId;
  to: FacilityId;
  km: number;
  minutes: number;
}

export interface CellMetrics {
  facilityId: FacilityId;
  medicineId: MedicineId;
  onHand: number;
  burnRate: number;
  avg7: number;
  avg14: number;
  daysOfStock: number;
  status: RiskStatus;
  stockoutDay: number | null;
  confidence: Confidence;
  mape: number;
  nearExpiryUnits: number;
  nearExpiryValue: number;
  expiryFlags: number;
  pendingInbound: number;
  need: number;
}

export interface ForecastPoint {
  day: number;
  actual: number | null;
  forecast: number | null;
  lower: number | null;
  upper: number | null;
  projectedStock: number | null;
}

export interface DonorOption {
  facilityId: FacilityId;
  transferable: number;
  wasteAvoided: number;
  distance: number;
  minutes: number;
  batchIds: string[];
  whyNot: string;
}

export interface Recommendation {
  id: string;
  type: RecommendationType;
  facilityId: FacilityId;
  medicineId: MedicineId;
  donorFacilityId?: FacilityId;
  quantity: number;
  maxQuantity: number;
  batchIds: string[];
  transitKm?: number;
  transitMinutes?: number;
  urgency: RiskStatus;
  daysToStockout: number | null;
  confidence: Confidence;
  reasoning: string;
  whyNot: string;
  poQty?: number;
  expectedArrivalDay?: number;
  emergency?: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  user: 'Demo Pharmacist';
  action: ActionType;
  medicineId: MedicineId;
  facilityId: FacilityId;
  donorFacilityId?: FacilityId;
  batchIds: string[];
  quantity: number;
  beforeFrom?: number;
  afterFrom?: number;
  beforeTo: number;
  afterTo: number;
  reason?: string;
  note?: string;
}

export interface AppState {
  today: number;
  inventory: Record<string, Batch[]>;
  history: Record<string, number[]>;
  pendingInbound: Record<string, number>;
  audit: AuditEntry[];
  version: number;
  undoState?: AppState;
}

export interface EngineResult {
  cells: CellMetrics[];
  forecasts: Record<string, ForecastPoint[]>;
  recommendations: Recommendation[];
  totalAtRiskUnits: number;
  totalAtRiskValue: number;
  predictedStockouts: number;
  activeAlerts: number;
}

export interface SeedData {
  facilities: Facility[];
  medicines: Medicine[];
  routes: NetworkRoute[];
  state: AppState;
}
