import { TODAY } from '../config/params';
import type { AppState, Facility, Medicine, NetworkRoute, SeedData, Batch } from '../types/domain';
import { keyFor } from '../utils/format';

export const FACILITIES: Facility[] = [
  { id: 'city-general', name: 'City General', shortName: 'City General', role: 'Hub', accent: '#0f766e' },
  { id: 'metro-north', name: 'Metro North', shortName: 'Metro North', role: 'Clinic', accent: '#1e3a5f' },
  { id: 'riverside', name: 'Riverside', shortName: 'Riverside', role: 'Clinic', accent: '#7c3aed' },
  { id: 'eastside', name: 'Eastside', shortName: 'Eastside', role: 'Clinic', accent: '#c24153' },
];

export const MEDICINES: Medicine[] = [
  { id: 'insulin-glargine', name: 'Insulin Glargine', shortName: 'Insulin Glargine', unit: 'vial', unitCost: 18, packSize: 10, leadTime: 5, reorderThreshold: 50, criticality: 'Critical', coldChain: true, baseRate: 8.5 },
  { id: 'amoxicillin', name: 'Amoxicillin 500mg', shortName: 'Amoxicillin', unit: 'capsule', unitCost: 0.42, packSize: 20, leadTime: 6, reorderThreshold: 100, criticality: 'Essential', coldChain: false, baseRate: 4.2 },
  { id: 'ceftriaxone', name: 'Ceftriaxone 1g Inj', shortName: 'Ceftriaxone', unit: 'vial', unitCost: 5.8, packSize: 10, leadTime: 7, reorderThreshold: 45, criticality: 'Essential', coldChain: false, baseRate: 7.8 },
  { id: 'adrenaline', name: 'Adrenaline 1mg Inj', shortName: 'Adrenaline', unit: 'ampoule', unitCost: 2.2, packSize: 10, leadTime: 6, reorderThreshold: 40, criticality: 'Critical', coldChain: false, baseRate: 5.8 },
  { id: 'paracetamol-iv', name: 'Paracetamol IV', shortName: 'Paracetamol IV', unit: 'bag', unitCost: 1.25, packSize: 20, leadTime: 4, reorderThreshold: 80, criticality: 'Essential', coldChain: false, baseRate: 5.2 },
  { id: 'salbutamol', name: 'Salbutamol Inhaler', shortName: 'Salbutamol', unit: 'inhaler', unitCost: 3.4, packSize: 12, leadTime: 8, reorderThreshold: 45, criticality: 'Essential', coldChain: false, baseRate: 2.8 },
  { id: 'enoxaparin', name: 'Enoxaparin 40mg', shortName: 'Enoxaparin', unit: 'syringe', unitCost: 9.5, packSize: 10, leadTime: 6, reorderThreshold: 35, criticality: 'Essential', coldChain: true, baseRate: 2.6 },
  { id: 'atorvastatin', name: 'Atorvastatin 20mg', shortName: 'Atorvastatin', unit: 'tablet', unitCost: 0.18, packSize: 50, leadTime: 9, reorderThreshold: 120, criticality: 'Essential', coldChain: false, baseRate: 3.5 },
  { id: 'azithromycin', name: 'Azithromycin 500mg', shortName: 'Azithromycin', unit: 'tablet', unitCost: 0.95, packSize: 20, leadTime: 7, reorderThreshold: 55, criticality: 'Essential', coldChain: false, baseRate: 2.1 },
  { id: 'ondansetron', name: 'Ondansetron 4mg Inj', shortName: 'Ondansetron', unit: 'ampoule', unitCost: 1.1, packSize: 20, leadTime: 5, reorderThreshold: 45, criticality: 'Essential', coldChain: false, baseRate: 2.4 },
];

export const ROUTES: NetworkRoute[] = [
  { from: 'city-general', to: 'metro-north', km: 6, minutes: 15 }, { from: 'metro-north', to: 'city-general', km: 6, minutes: 15 },
  { from: 'city-general', to: 'riverside', km: 14, minutes: 30 }, { from: 'riverside', to: 'city-general', km: 14, minutes: 30 },
  { from: 'city-general', to: 'eastside', km: 22, minutes: 45 }, { from: 'eastside', to: 'city-general', km: 22, minutes: 45 },
  { from: 'metro-north', to: 'riverside', km: 9, minutes: 20 }, { from: 'riverside', to: 'metro-north', km: 9, minutes: 20 },
  { from: 'metro-north', to: 'eastside', km: 18, minutes: 40 }, { from: 'eastside', to: 'metro-north', km: 18, minutes: 40 },
  { from: 'riverside', to: 'eastside', km: 11, minutes: 25 }, { from: 'eastside', to: 'riverside', km: 11, minutes: 25 },
];

const pseudoRandom = (seed: number): number => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

const makeHistory = (facilityIndex: number, medicine: Medicine, rate: number): number[] => Array.from({ length: 60 }, (_, index) => {
  const day = index + 1;
  const weekdayFactor = [1, 0.94, 1.06, 1.02, 1.1, 1.18, 0.78][day % 7] ?? 1;
  const trend = 1 + day * 0.0015;
  const noise = 0.88 + pseudoRandom(42 + facilityIndex * 17 + medicine.baseRate * 11 + day) * 0.24;
  return Math.max(1, Math.round(rate * weekdayFactor * trend * noise));
});

const addBatch = (inventory: Record<string, Batch[]>, batch: Batch): void => {
  const key = keyFor(batch.facilityId, batch.medicineId);
  inventory[key] = [...(inventory[key] ?? []), batch];
};

export const createSeedData = (): SeedData => {
  const inventory: Record<string, Batch[]> = {};
  const history: Record<string, number[]> = {};
  const pendingInbound: Record<string, number> = {};
  FACILITIES.forEach((facility, facilityIndex) => MEDICINES.forEach((medicine) => {
    const key = keyFor(facility.id, medicine.id);
    const scenarioRate = medicine.id === 'ceftriaxone' && facility.id === 'metro-north' ? 3 : medicine.id === 'insulin-glargine' && facility.id === 'riverside' ? 2.5 : medicine.baseRate;
    history[key] = makeHistory(facilityIndex, medicine, scenarioRate);
    pendingInbound[key] = 0;
  }));

  MEDICINES.forEach((medicine) => FACILITIES.forEach((facility, facilityIndex) => {
    let units = Math.round(medicine.baseRate * 18 + 75 + (facility.id === 'city-general' ? 40 : 0));
    let expiryDay = TODAY + 130;
    if (facility.id === 'city-general' && medicine.id === 'ceftriaxone') { units = 29; expiryDay = TODAY + 90; }
    if (facility.id === 'city-general' && medicine.id === 'insulin-glargine') { units = 38; expiryDay = TODAY + 100; }
    if (facility.id === 'metro-north' && medicine.id === 'ceftriaxone') { units = 140; expiryDay = TODAY + 24; }
    if (facility.id === 'riverside' && medicine.id === 'insulin-glargine') { units = 100; expiryDay = TODAY + 20; }
    if (facility.id === 'eastside' && medicine.id === 'adrenaline') { units = 24; expiryDay = TODAY + 100; }
    if (medicine.id === 'adrenaline' && facility.id !== 'eastside') { units = 55; expiryDay = TODAY + 100; }
    addBatch(inventory, { id: `${facility.id}-${medicine.id}-01`, batchNo: `${medicine.id.slice(0, 2).toUpperCase()}-${String(facilityIndex + 1)}01`, facilityId: facility.id, medicineId: medicine.id, units, expiryDay });
    if (facility.id === 'city-general' && medicine.id === 'amoxicillin') addBatch(inventory, { id: `${facility.id}-${medicine.id}-02`, batchNo: 'AM-2042', facilityId: facility.id, medicineId: medicine.id, units: 80, expiryDay: TODAY + 25 });
  }));

  const state: AppState = { today: TODAY, inventory, history, pendingInbound, audit: [], version: 1 };
  return { facilities: FACILITIES, medicines: MEDICINES, routes: ROUTES, state };
};
