/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { createSeedData } from '../engine/seed';
import { loadState, saveState } from './persistence';
import { createReducer } from './reducer';
import type { Action } from './actions';
import type { AppState } from '../types/domain';

interface StateContextValue { state: AppState; dispatch: Dispatch<Action>; }
const StateContext = createContext<StateContextValue | null>(null);
const seed = createSeedData();

export const AppStateProvider = ({ children }: { children: ReactNode }): JSX.Element => {
  const reducer = useMemo(() => createReducer(seed.medicines), []);
  const [state, dispatch] = useReducer(reducer, undefined, () => loadState() ?? seed.state);
  useEffect(() => { saveState(state); }, [state]);
  return <StateContext.Provider value={{ state, dispatch }}>{children}</StateContext.Provider>;
};

export const useAppState = (): StateContextValue => {
  const context = useContext(StateContext);
  if (!context) throw new Error('useAppState must be used inside AppStateProvider');
  return context;
};
