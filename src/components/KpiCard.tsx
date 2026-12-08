import type { LucideIcon } from 'lucide-react';

export const KpiCard = ({ label, value, detail, icon: Icon, tone, pulse }: { label: string; value: string | number; detail: string; icon: LucideIcon; tone: string; pulse?: boolean }): JSX.Element => <article className={`kpi-card ${pulse ? 'kpi-pulse' : ''}`}><div className={`kpi-icon ${tone}`}><Icon size={18} aria-hidden="true" /></div><div className="kpi-copy"><span className="eyebrow">{label}</span><strong>{value}</strong><span className="kpi-detail">{detail}</span></div></article>;
