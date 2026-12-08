import { lazy, Suspense, useMemo, useState } from 'react';
import { Menu, Bell, CircleHelp, ChevronDown, ArrowUpRight } from 'lucide-react';
import { Sidebar, type ViewId } from './components/Sidebar';
import { Toast } from './components/Toast';
import { Overview } from './features/overview/Overview';
import { Recommendations } from './features/recommendations/Recommendations';
import { SimulationBar } from './features/simulation/SimulationBar';
import { useAppState } from './state/AppState';
import { useEngine } from './hooks/useEngine';
import { useToast, useUndo } from './hooks/useToast';
import { MEDICINES } from './engine/seed';
import type { FacilityId, MedicineId } from './types/domain';

const Detail = lazy(() => import('./features/detail/Detail').then((module) => ({ default: module.Detail })));
const Audit = lazy(() => import('./features/audit/Audit').then((module) => ({ default: module.Audit })));

export const App = (): JSX.Element => {
  const { state, dispatch } = useAppState();
  const engine = useEngine(state);
  const { toast, showToast } = useToast();
  const { canUndo, armUndo, clearUndo } = useUndo();
  const [view, setView] = useState<ViewId>('overview');
  const [navOpen, setNavOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ facilityId: FacilityId; medicineId: MedicineId }>({ facilityId: 'city-general', medicineId: 'ceftriaxone' });
  const [resetOpen, setResetOpen] = useState(false);
  const currentPage = useMemo(() => ({ overview: 'Network overview', detail: 'Medicine detail', recommendations: 'Recommendations', audit: 'Audit & history' })[view], [view]);
  const handleSimulate = (): void => { dispatch({ type: 'SIMULATE_DAY' }); showToast('Next day simulated — balances, expiry and forecasts recalculated.'); armUndo(); };
  const handleReset = (): void => { dispatch({ type: 'RESET' }); setResetOpen(false); clearUndo(); showToast('Demo reset to the deterministic day 61 scenario.'); };
  const handleUndo = (): void => { dispatch({ type: 'UNDO_LAST' }); clearUndo(); showToast('Last action undone.'); };
  const handleSelectCell = (facilityId: FacilityId, medicineId: MedicineId): void => { setSelectedCell({ facilityId, medicineId }); setView('detail'); };
  return <div className="app-shell"><Sidebar view={view} onViewChange={setView} open={navOpen} onClose={() => setNavOpen(false)} /><div className="main-shell"><header className="topbar"><button className="icon-button mobile-menu" onClick={() => setNavOpen(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="breadcrumbs"><span>MedPulse AI</span><span>/</span><strong>{currentPage}</strong></div><div className="topbar-actions"><button className="icon-button" aria-label="Help and documentation"><CircleHelp size={18} /></button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span /></button><div className="user-menu"><div className="avatar">DP</div><div className="user-name"><strong>Demo Pharmacist</strong><span>Network admin</span></div><ChevronDown size={15} /></div></div></header><main id="main-content" className="main-content"><div className="system-banner"><span className="banner-pulse" /><strong>Decision intelligence active</strong><span>4 facilities · {MEDICINES.length} medicines · computed from seeded demo data</span><button className="banner-link" onClick={() => setView('recommendations')}>Review queue <ArrowUpRight size={13} /></button></div><Suspense fallback={<div className="empty-state loading-state">Loading view…</div>}>{view === 'overview' && <Overview engine={engine} today={state.today} onSelectCell={handleSelectCell} onViewRecommendations={() => setView('recommendations')} />}{view === 'detail' && <Detail state={state} engine={engine} initialCell={selectedCell} onBack={() => setView('overview')} />}{view === 'recommendations' && <Recommendations engine={engine} dispatch={(action) => { dispatch(action); if (action.type === 'APPROVE_RECOMMENDATION' || action.type === 'REJECT_RECOMMENDATION') armUndo(); }} onToast={showToast} />}{view === 'audit' && <Audit state={state} />}</Suspense></main><SimulationBar today={state.today} onSimulate={handleSimulate} onReset={() => setResetOpen(true)} onUndo={handleUndo} canUndo={canUndo} /></div><Toast message={toast} />{resetOpen && <div className="modal-backdrop" role="presentation"><section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title"><span className="modal-icon"><Menu size={19} /></span><h2 id="reset-title">Reset demo data?</h2><p>This restores the exact day 61 scenario and clears the audit history. Your current simulation progress will be lost.</p><div className="modal-actions"><button className="secondary-button" onClick={() => setResetOpen(false)}>Keep current data</button><button className="danger-button" onClick={handleReset}>Reset scenario</button></div></section></div>}</div>;
};
