export const formatNumber = (value: number, digits = 0): string =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

export const formatDay = (day: number): string => {
  const date = new Date(Date.UTC(2025, 0, 1 + day - 1));
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date);
};

export const formatDayLong = (day: number): string => {
  const date = new Date(Date.UTC(2025, 0, 1 + day - 1));
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
};

export const keyFor = (facilityId: string, medicineId: string): string => `${facilityId}__${medicineId}`;

export const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);
