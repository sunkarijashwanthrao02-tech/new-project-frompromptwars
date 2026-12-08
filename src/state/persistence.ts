import type { AppState } from '../types/domain';

const STORAGE_KEY = 'medpulse-ai-state-v1';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isValidState = (value: unknown): value is AppState => {
  if (!isRecord(value)) return false;
  if (typeof value.today !== 'number' || typeof value.version !== 'number') return false;
  if (!isRecord(value.inventory) || !isRecord(value.history) || !isRecord(value.pendingInbound)) return false;
  if (!Array.isArray(value.audit)) return false;
  try { return JSON.stringify(value).length < 1_000_000; } catch { return false; }
};

export const loadState = (): AppState | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidState(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const saveState = (state: AppState): void => {
  try {
    const persisted = { ...state, undoState: undefined };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // Persistence is best-effort; the in-memory app remains usable.
  }
};

export const clearState = (): void => {
  try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* no-op */ }
};
