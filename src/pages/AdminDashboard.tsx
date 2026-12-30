import {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {AlertTriangle, ArrowRight} from 'lucide-react';
import {AppRoute, TicketStatus} from '../types/itsm';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useTheme} from '../context/ThemeContext';
import {useToast} from '../context/ToastContext';
import {useTicketMetrics} from '../hooks/useTicketMetrics';
import {formatDateShort, formatDurationMinutes, getResolutionMinutes} from '../utils/formatters';
import {evaluateTicketSla} from '../utils/sla';
import {KpiCard, EmptyState} from '../components/Common';
import {PriorityBadge, StatusBadge} from '../components/Badges';

interface AdminDashboardProps {
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

export function AdminDashboard({onNavigate}: AdminDashboardProps) {
  const {currentUser} = useAuth();
  const {tickets, itTeam, assignTicket} = useItsm();
  const {theme} = useTheme();
  const toast = useToast();
  const metrics = useTicketMetrics(tickets);
  const [trendMode, setTrendMode] = useState<'weekly' | 'monthly'>('weekly');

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

  const unassignedQueue = useMemo(
    () =>
      tickets
        .filter((t) => !t.assignedToId && t.status !== TicketStatus.Completed)
        .slice(0, 6),
    [tickets]
  );

  const recentTickets = useMemo(() => tickets.slice(0, 6), [tickets]);

  const teamStats = useMemo(() => {
    return itTeam.map((member) => {
      const assignedList = tickets.filter((t) => t.assignedToId === member.id);
      const completedList = assignedList.filter((t) => t.status === TicketStatus.Completed);
      const activeCount = assignedList.length - completedList.length;
      const inProgressCount = assignedList.filter((t) => t.status === TicketStatus.InProgress).length;
      const resTimes = completedList
        .map((t) => getResolutionMinutes(t.createdAt, t.completedAt))
        .filter((m): m is number => m !== null);
      const avgHrs =
        resTimes.length > 0
          ? Number((resTimes.reduce((s, v) => s + v, 0) / resTimes.length / 60).toFixed(1))
          : 0;
      return {
        name: member.name,
        active: activeCount,
        inProgress: inProgressCount,
        completed: completedList.length,
        avgHours: avgHrs,
      };
    });
  }, [itTeam, tickets]);

  const trendData = useMemo(() => {
    const now = Date.now();
    if (trendMode === 'weekly') {
      return Array.from({length: 7}).map((_, idx) => {
        const dayOffset = 6 - idx;
        const start = new Date(now - dayOffset * 86400000);
        start.setHours(0, 0, 0, 0);
        const end = new Date(start.getTime() + 86400000);
        const created = tickets.filter((t) => {
          const ms = new Date(t.createdAt).getTime();
          return ms >= start.getTime() && ms < end.getTime();
        }).length;
        const resolved = tickets.filter((t) => {
          if (!t.completedAt) return false;
          const ms = new Date(t.completedAt).getTime();
          return ms >= start.getTime() && ms < end.getTime();
        }).length;
        return {
          label: start.toLocaleDateString('en-IN', {weekday: 'short', day: 'numeric'}),
          created,
          resolved,
        };
      });
    }
    return Array.from({length: 4}).map((_, idx) => {
      const weekOffset = 3 - idx;
      const endMs = now - weekOffset * 7 * 86400000;
      const startMs = endMs - 7 * 86400000;
      const created = tickets.filter((t) => {
        const ms = new Date(t.createdAt).getTime();
        return ms >= startMs && ms < endMs;
      }).length;
      const resolved = tickets.filter((t) => {
        if (!t.completedAt) return false;
        const ms = new Date(t.completedAt).getTime();
        return ms >= startMs && ms < endMs;
      }).length;
      return {
        label: `Week ${idx + 1}`,
        created,
        resolved,
      };
    });
  }, [tickets, trendMode]);

  const handleQuickAssign = (ticketId: string, assigneeId: string) => {
    if (!currentUser || !assigneeId) return;
    try {
      const member = itTeam.find((m) => m.id === assigneeId);
      assignTicket(currentUser, ticketId, assigneeId);
      toast.success('Ticket assigned', `${ticketId} assigned to ${member?.name ?? 'IT Team'}.`);
    } catch (err) {
      toast.error('Assignment failed', err instanceof Error ? err.message : 'Unable to assign.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Organization overview · SLA Compliance {metrics.slaCompliance}%
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Welcome back, {currentUser?.name}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('unassigned-tickets')}
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Unassigned Queue ({metrics.unassigned})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
          >
            Reports &amp; Analytics
          </button>
        </div>
      </div>

      {/* 9 Required KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          label="Total Tickets"
          value={metrics.total}
          onClick={() => onNavigate('all-tickets')}
        />
        <KpiCard
          label="Open"
          value={metrics.open}
          accent="blue"
          onClick={() => onNavigate('all-tickets')}
        />
        <KpiCard
          label="Unassigned"
          value={metrics.unassigned}
          accent="purple"
          onClick={() => onNavigate('unassigned-tickets')}
        />
        <KpiCard
          label="Assigned"
          value={metrics.assigned}
          accent="purple"
          onClick={() => onNavigate('all-tickets')}
        />
        <KpiCard
          label="In Progress"
          value={metrics.inProgress}
          accent="amber"
          onClick={() => onNavigate('all-tickets')}
        />
        <KpiCard
          label="On Hold"
          value={metrics.onHold}
          accent="slate"
          onClick={() => onNavigate('all-tickets')}
        />
        <KpiCard
          label="Completed"
          value={metrics.completed}
          accent="green"
          onClick={() => onNavigate('all-tickets')}
        />
        <KpiCard
          label="Overdue"
          value={metrics.overdue}
          accent="red"
          hint="SLA breached"
          onClick={() => onNavigate('all-tickets')}
        />
        <KpiCard
          label="Avg Resolution"
          value={formatDurationMinutes(metrics.avgResolutionMinutes)}
          hint={`${metrics.slaCompliance}% SLA met`}
        />
      </div>

      {/* Unassigned Queue + Overdue Alert Queue */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Unassigned Ticket Queue
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Assign incoming tickets directly to Rishi, Ravi, or Vijay
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('unassigned-tickets')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4">
            {unassignedQueue.length === 0 ? (
              <EmptyState
                title="All tickets are assigned"
                description="No open tickets are currently waiting in the unassigned queue."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-3">Ticket ID</th>
                      <th className="py-2 pr-3">Subject</th>
                      <th className="py-2 pr-3">Priority</th>
                      <th className="py-2 text-right">Quick Assign</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {unassignedQueue.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3 whitespace-nowrap font-mono font-medium text-blue-700 dark:text-blue-400">
                          <button
                            type="button"
                            onClick={() => onNavigate('ticket-detail', t.id)}
                            className="hover:underline"
                          >
                            {t.id}
                          </button>
                        </td>
                        <td className="max-w-[230px] py-2.5 pr-3">
                          <button
                            type="button"
                            onClick={() => onNavigate('ticket-detail', t.id)}
                            className="block truncate text-left font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                          >
                            {t.subject}
                          </button>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t.category} · {formatDateShort(t.createdAt)}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <PriorityBadge priority={t.priority} />
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          <select
                            defaultValue=""
                            onChange={(e) => handleQuickAssign(t.id, e.target.value)}
                            aria-label={`Assign ticket ${t.id}`}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <option value="" disabled>
                              Assign to…
                            </option>
                            {itTeam.map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.name}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
                Overdue SLA Tickets
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active tickets that exceeded resolution targets
              </p>
            </div>
            <span className="text-xs font-semibold text-red-600 dark:text-red-400 tabular-nums">
              {metrics.overdue} breached
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {metrics.overdueTickets.length === 0 ? (
              <EmptyState
                title="Zero SLA breaches"
                description="All active tickets are currently operating within configured SLA targets."
              />
            ) : (
              metrics.overdueTickets.slice(0, 5).map((t) => {
                const sla = evaluateTicketSla(t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onNavigate('ticket-detail', t.id)}
                    className="flex w-full items-start justify-between gap-3 rounded-lg border border-red-200/80 bg-red-50/50 p-3 text-left transition-colors hover:bg-red-50 dark:border-red-900/50 dark:bg-red-950/20 dark:hover:bg-red-950/35"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-red-700 dark:text-red-400">
                          {t.id}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.assignedToName ?? 'Unassigned'}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                        {t.subject}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-red-700 dark:text-red-400 tabular-nums">
                      {sla.label}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Analytics Row 1: Status Donut + Trends */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Status Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current ticket breakdown across workflow stages
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.byStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                >
                  {metrics.byStatus.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  verticalAlign="bottom"
                  height={32}
                  iconType="circle"
                  formatter={(v) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300">{v}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ticket Trends
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tickets raised versus completed over time
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTrendMode('weekly')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  trendMode === 'weekly'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('monthly')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  trendMode === 'monthly'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{top: 8, right: 12, left: -16, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  verticalAlign="bottom"
                  height={28}
                  formatter={(v) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300">{v}</span>
                  )}
                />
                <Line
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{r: 3.5, fill: '#2563EB'}}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Completed"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  dot={{r: 3.5, fill: '#16A34A'}}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Analytics Row 2: Category + Priority + Team Workload + Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Tickets by Issue Category
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Top request volume across enterprise categories
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.byCategory.slice(0, 7)}
                layout="vertical"
                margin={{top: 0, right: 16, left: 10, bottom: 0}}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="shortName" width={125} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Tickets" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Tickets by Priority
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribution of ticket urgency tiers
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.byPriority} margin={{top: 8, right: 12, left: -16, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="priority" tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Tickets" radius={[4, 4, 0, 0]} barSize={42}>
                  {metrics.byPriority.map((entry) => (
                    <Cell key={entry.priority} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            IT Team Workload Comparison
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active queue versus completed volume per engineer
          </p>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamStats} margin={{top: 8, right: 12, left: -16, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{fill: axisTick, fontSize: 12}} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  formatter={(v) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300">{v}</span>
                  )}
                />
                <Bar dataKey="active" name="Active Queue" fill="#7C3AED" radius={[4, 4, 0, 0]} barSize={28} />
                <Bar dataKey="completed" name="Completed" fill="#16A34A" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            IT Team Resolution Performance
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Average resolution time in hours (lower is faster)
          </p>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamStats} margin={{top: 8, right: 12, left: -16, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{fill: axisTick, fontSize: 12}} axisLine={false} tickLine={false} />
                <YAxis tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} unit="h" />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="avgHours" name="Avg Resolution (hrs)" fill={isDark ? '#3B82F6' : '#0F172A'} radius={[4, 4, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Tickets */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Tickets
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Latest support requests submitted across the organization
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('all-tickets')}
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            View all tickets <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4">Ticket ID</th>
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Priority</th>
                <th className="py-2.5 pr-4">Assigned To</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-4 whitespace-nowrap font-mono font-medium text-blue-700 dark:text-blue-400">
                    <button
                      type="button"
                      onClick={() => onNavigate('ticket-detail', t.id)}
                      className="hover:underline"
                    >
                      {t.id}
                    </button>
                  </td>
                  <td className="max-w-[260px] py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => onNavigate('ticket-detail', t.id)}
                      className="block truncate text-left font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                    >
                      {t.subject}
                    </button>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {t.category}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                    {t.assignedToName ?? 'Unassigned'}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <StatusBadge status={t.status} size="xs" showLock />
                  </td>
                  <td className="py-3 text-right whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                    {formatDateShort(t.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
