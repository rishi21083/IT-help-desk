import {
  CheckCircle2,
  Clock,
  Lock,
  PauseCircle,
  UserCheck,
  AlertOctagon,
  ArrowUp,
  Minus,
  ArrowDown,
  CircleDot,
} from 'lucide-react';
import {TicketPriority, TicketStatus, UserAccountStatus} from '../types/itsm';

const STATUS_CONFIG: Record<
  TicketStatus,
  {classes: string; icon: typeof CircleDot; label: string}
> = {
  [TicketStatus.Open]: {
    label: 'Open',
    icon: CircleDot,
    classes:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  },
  [TicketStatus.Assigned]: {
    label: 'Assigned',
    icon: UserCheck,
    classes:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
  },
  [TicketStatus.InProgress]: {
    label: 'In Progress',
    icon: Clock,
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  [TicketStatus.OnHold]: {
    label: 'On Hold',
    icon: PauseCircle,
    classes:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/40 dark:text-slate-300 dark:border-slate-600/50',
  },
  [TicketStatus.Completed]: {
    label: 'Completed',
    icon: CheckCircle2,
    classes:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
};

export function StatusBadge({
  status,
  showLock = false,
  size = 'sm',
}: {
  status: TicketStatus;
  showLock?: boolean;
  size?: 'xs' | 'sm';
}) {
  const cfg = STATUS_CONFIG[status];
  const Icon = showLock && status === TicketStatus.Completed ? Lock : cfg.icon;
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border font-medium ${pad} ${cfg.classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {cfg.label}
    </span>
  );
}

const PRIORITY_CONFIG: Record<
  TicketPriority,
  {classes: string; icon: typeof ArrowUp}
> = {
  [TicketPriority.Critical]: {
    icon: AlertOctagon,
    classes: 'text-red-700 dark:text-red-400',
  },
  [TicketPriority.High]: {
    icon: ArrowUp,
    classes: 'text-orange-700 dark:text-orange-400',
  },
  [TicketPriority.Medium]: {
    icon: Minus,
    classes: 'text-amber-700 dark:text-amber-400',
  },
  [TicketPriority.Low]: {
    icon: ArrowDown,
    classes: 'text-slate-600 dark:text-slate-400',
  },
};

export function PriorityBadge({priority}: {priority: TicketPriority}) {
  const cfg = PRIORITY_CONFIG[priority];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold ${cfg.classes}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {priority}
    </span>
  );
}

export function AccountStatusLabel({status}: {status: UserAccountStatus}) {
  const active = status === UserAccountStatus.Active;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${
        active
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
      }`}
    >
      {status}
    </span>
  );
}
