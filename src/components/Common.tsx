import {ReactNode} from 'react';
import {Inbox} from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({icon, title, description, action}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/40">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: 'default' | 'blue' | 'purple' | 'amber' | 'slate' | 'green' | 'red';
  onClick?: () => void;
}

const ACCENT_VALUE: Record<NonNullable<KpiCardProps['accent']>, string> = {
  default: 'text-slate-900 dark:text-slate-50',
  blue: 'text-blue-700 dark:text-blue-400',
  purple: 'text-purple-700 dark:text-purple-400',
  amber: 'text-amber-700 dark:text-amber-400',
  slate: 'text-slate-700 dark:text-slate-300',
  green: 'text-emerald-700 dark:text-emerald-400',
  red: 'text-red-700 dark:text-red-400',
};

export function KpiCard({
  label,
  value,
  hint,
  accent = 'default',
  onClick,
}: KpiCardProps) {
  const interactive = Boolean(onClick);
  const Wrapper = interactive ? 'button' : 'div';
  return (
    <Wrapper
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={`flex w-full flex-col rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors dark:border-slate-800 dark:bg-slate-900 ${
        interactive
          ? 'cursor-pointer hover:border-blue-300 hover:bg-blue-50/20 dark:hover:border-blue-700 dark:hover:bg-slate-800/80'
          : ''
      }`}
    >
      <span className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <span
        className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${ACCENT_VALUE[accent]}`}
      >
        {value}
      </span>
      {hint && (
        <span className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
          {hint}
        </span>
      )}
    </Wrapper>
  );
}
