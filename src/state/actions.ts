import type { Recommendation } from '../types/domain';

export type Action =
  | { type: 'APPROVE_RECOMMENDATION'; recommendation: Recommendation; quantity: number }
  | { type: 'REJECT_RECOMMENDATION'; recommendation: Recommendation; reason: string; note?: string }
  | { type: 'SIMULATE_DAY' }
  | { type: 'RESET' }
  | { type: 'UNDO_LAST' };
