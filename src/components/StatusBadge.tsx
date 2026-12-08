import { AlertTriangle, CheckCircle2, CircleAlert, PackageSearch } from 'lucide-react';
import type { RiskStatus } from '../types/domain';
import { STATUS_LABELS } from '../config/params';

const icons = { HEALTHY: CheckCircle2, LOW: CircleAlert, CRITICAL: AlertTriangle } as const;

export const StatusBadge = ({ status, compact = false }: { status: RiskStatus; compact?: boolean }): JSX.Element => {
  const Icon = icons[status];
  return <span className={`status-badge status-${status.toLowerCase()} ${compact ? 'status-compact' : ''}`}><Icon size={compact ? 13 : 15} aria-hidden="true" /><span>{STATUS_LABELS[status]}</span></span>;
};

export const ExpiryBadge = ({ units }: { units: number }): JSX.Element | null => units <= 0 ? null : <span className="expiry-badge"><PackageSearch size={13} aria-hidden="true" /> {units} at risk</span>;
