import {useMemo} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {ArrowRight} from 'lucide-react';
import {AppRoute, TicketPriority, TicketStatus} from '../types/itsm';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useTheme} from '../context/ThemeContext';
import {useTicketMetrics} from '../hooks/useTicketMetrics';
import {formatDateShort, formatDurationMinutes} from '../utils/formatters';
import {evaluateTicketSla} from '../utils/sla';
import {EmptyState, KpiCard} from '../components/Common';
import {PriorityBadge, StatusBadge} from '../components/Badges';

interface ItDashboardProps {
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

const PRIORITY_ORDER: Record<TicketPriority, number> = {
  [TicketPriority.Critical]: 4,
  [TicketPriority.High]: 3,
  [TicketPriority.Medium]: 2,
  [TicketPriority.Low]: 1,
};

export function ItDashboard({onNavigate}: ItDashboardProps) {
  const {currentUser} = useAuth();
  const {tickets} = useItsm();
  const {theme} = useTheme();

  const myTickets = useMemo(
    () => (currentUser ? tickets.filter((t) => t.assignedToId === currentUser.id) : []),
    [tickets, currentUser]
  );

  const metrics = useTicketMetrics(myTickets);

  const priorityQueue = useMemo(
    () =>
      myTickets
        .filter((t) => t.status !== TicketStatus.Completed)
        .sort((a, b) => PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority])
        .slice(0, 6),
    [myTickets]
  );

  const recentAssignments = useMemo(
    () =>
      [...myTickets]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5),
    [myTickets]
  );

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const axisTick = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '8px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {currentUser?.title ?? 'IT Support Engineer'} · Personal Queue
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Welcome back, {currentUser?.name}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('in-progress-tickets')}
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            In Progress ({metrics.inProgress})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assigned-tickets')}
            className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Open Assigned Queue
          </button>
        </div>
      </div>

      {/* 7 Operational KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <KpiCard
          label="My Assigned"
          value={metrics.total}
          onClick={() => onNavigate('assigned-tickets')}
        />
        <KpiCard
          label="Pending"
          value={metrics.assigned}
          accent="purple"
          hint="Awaiting start"
          onClick={() => onNavigate('assigned-tickets')}
        />
        <KpiCard
          label="In Progress"
          value={metrics.inProgress}
          accent="amber"
          onClick={() => onNavigate('in-progress-tickets')}
        />
        <KpiCard
          label="On Hold"
          value={metrics.onHold}
          accent="slate"
          onClick={() => onNavigate('assigned-tickets')}
        />
        <KpiCard
          label="Completed"
          value={metrics.completed}
          accent="green"
          onClick={() => onNavigate('completed-tickets')}
        />
        <KpiCard
          label="Overdue"
          value={metrics.overdue}
          accent="red"
          hint="SLA breached"
        />
        <KpiCard
          label="Avg Resolution"
          value={formatDurationMinutes(metrics.avgResolutionMinutes)}
          hint={`${metrics.slaCompliance}% SLA met`}
        />
      </div>

      {/* Priority Queue + Personal Performance Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Priority-Wise Active Queue
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Open work ordered from Critical to Low priority
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assigned-tickets')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4">
            {priorityQueue.length === 0 ? (
              <EmptyState
                title="Queue is clear"
                description="No active tickets are currently assigned to you."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-3">Ticket ID</th>
                      <th className="py-2 pr-3">Subject</th>
                      <th className="py-2 pr-3">Priority</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">SLA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {priorityQueue.map((t) => {
                      const sla = evaluateTicketSla(t);
                      return (
                        <tr
                          key={t.id}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                            sla.isBreached ? 'bg-red-50/40 dark:bg-red-950/15' : ''
                          }`}
                        >
                          <td className="py-2.5 pr-3 whitespace-nowrap font-mono font-medium text-blue-700 dark:text-blue-400">
                            <button
                              type="button"
                              onClick={() => onNavigate('ticket-detail', t.id)}
                              className="hover:underline"
                            >
                              {t.id}
                            </button>
                          </td>
                          <td className="max-w-[220px] py-2.5 pr-3">
                            <button
                              type="button"
                              onClick={() => onNavigate('ticket-detail', t.id)}
                              className="block truncate text-left font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                            >
                              {t.subject}
                            </button>
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <PriorityBadge priority={t.priority} />
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <StatusBadge status={t.status} size="xs" />
                          </td>
                          <td
                            className={`py-2.5 text-right whitespace-nowrap text-[11px] font-medium tabular-nums ${
                              sla.isBreached
                                ? 'text-red-600 dark:text-red-400'
                                : sla.tone === 'warning'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {sla.label}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Personal Ticket Performance
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribution across your assigned workflow stages
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.byStatus.filter((s) => s.name !== TicketStatus.Open)}
                margin={{top: 8, right: 12, left: -16, bottom: 0}}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" name="Tickets" radius={[4, 4, 0, 0]} barSize={38}>
                  {metrics.byStatus
                    .filter((s) => s.name !== TicketStatus.Open)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Assignments */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Recent Activity &amp; Assignments
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Most recently updated tickets assigned specifically to you
        </p>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {recentAssignments.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onNavigate('ticket-detail', t.id)}
              className="flex w-full flex-col gap-2 py-3 text-left transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-slate-800/40"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                    {t.id}
                  </span>
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {t.subject}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {t.createdByName} · {t.department} · {t.category}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <StatusBadge status={t.status} size="xs" showLock />
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {formatDateShort(t.updatedAt)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
