import { MAX_NOTE_LENGTH } from '../config/params';

export const validateQuantity = (raw: string, max: number): { valid: boolean; value: number; error?: string } => {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { valid: false, value: 0, error: 'Enter a quantity.' };
  const value = Number(trimmed);
  if (!Number.isFinite(value) || !Number.isInteger(value)) return { valid: false, value: 0, error: 'Use a whole number.' };
  if (value < 1) return { valid: false, value, error: 'Quantity must be at least 1.' };
  if (value > max) return { valid: false, value, error: `Quantity cannot exceed ${max} units.` };
  return { valid: true, value };
};

export const validateNote = (note: string): { valid: boolean; value: string; error?: string } => {
  const value = note.trim();
  if (value.length > MAX_NOTE_LENGTH) return { valid: false, value, error: `Note must be ${MAX_NOTE_LENGTH} characters or fewer.` };
  if (/[\u0000-\u001F\u007F]/.test(value)) return { valid: false, value, error: 'Note contains unsupported control characters.' };
  return { valid: true, value };
};

export const validateSearch = (value: string): string => value.trim().slice(0, 80).replace(/[\u0000-\u001F\u007F]/g, '');

export const escapeCsvCell = (value: string | number): string => {
  const raw = String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const toCsv = (rows: Array<Array<string | number>>): string => rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
