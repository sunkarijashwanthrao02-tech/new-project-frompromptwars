import { Activity, ClipboardList, FileClock, LayoutDashboard, PackageSearch, X } from 'lucide-react';

export type ViewId = 'overview' | 'detail' | 'recommendations' | 'audit';

const navItems: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Network overview', icon: LayoutDashboard },
  { id: 'detail', label: 'Medicine detail', icon: Activity },
  { id: 'recommendations', label: 'Recommendations', icon: ClipboardList },
  { id: 'audit', label: 'Audit & history', icon: FileClock },
];

export const Sidebar = ({ view, onViewChange, open, onClose }: { view: ViewId; onViewChange: (view: ViewId) => void; open: boolean; onClose: () => void }): JSX.Element => <>
  {open && <button className="sidebar-scrim" onClick={onClose} aria-label="Close navigation" />}
  <aside className={`sidebar ${open ? 'sidebar-open' : ''}`} aria-label="Primary navigation">
    <div className="brand"><div className="brand-mark"><Activity size={18} strokeWidth={2.8} /></div><div><strong>MedPulse</strong><span>AI operations</span></div><button className="icon-button mobile-close" onClick={onClose} aria-label="Close navigation"><X size={18} /></button></div>
    <div className="workspace-switcher"><span className="switcher-dot" /><div><span className="eyebrow">Workspace</span><strong>Demo Network</strong></div><span className="live-dot">Live</span></div>
    <nav className="nav-list">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${view === id ? 'nav-active' : ''}`} onClick={() => { onViewChange(id); onClose(); }}><Icon size={18} aria-hidden="true" /><span>{label}</span>{id === 'recommendations' && <span className="nav-count">7</span>}</button>)}</nav>
    <div className="sidebar-footer"><div className="mini-health"><PackageSearch size={16} /><div><strong>Supply health</strong><span>Network monitoring on</span></div><span className="health-pulse" /></div><p>MedPulse AI<br /><span>Decision intelligence for care teams</span></p></div>
  </aside>
</>;
