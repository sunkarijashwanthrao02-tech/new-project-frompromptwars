import { useMemo } from 'react';
import { runEngine } from '../engine';
import { FACILITIES, MEDICINES, ROUTES } from '../engine/seed';
import type { AppState, EngineResult } from '../types/domain';

export const useEngine = (state: AppState): EngineResult => useMemo(() => runEngine(state, FACILITIES, MEDICINES, ROUTES), [state]);
