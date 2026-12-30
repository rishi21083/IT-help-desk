import {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {Download} from 'lucide-react';
import {TicketStatus} from '../types/itsm';
import {useItsm} from '../context/ItsmContext';
import {useTheme} from '../context/ThemeContext';
import {useToast} from '../context/ToastContext';
import {useTicketMetrics} from '../hooks/useTicketMetrics';
import {formatDurationMinutes, getResolutionMinutes} from '../utils/formatters';
import {calculateSlaCompliancePercent} from '../utils/sla';
import {exportTicketsToCsv} from '../utils/csv';
import {KpiCard} from '../components/Common';

export function ReportsPage() {
  const {tickets, itTeam} = useItsm();
  const {theme} = useTheme();
  const toast = useToast();

  const [rangePreset, setRangePreset] = useState<'7d' | '30d' | '90d' | 'all' | 'custom'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filteredTickets = useMemo(() => {
    const now = Date.now();
    if (rangePreset === 'all') return tickets;
    if (rangePreset === 'custom') {
      const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
      const toMs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;
      return tickets.filter((t) => {
        const ms = new Date(t.createdAt).getTime();
        if (fromMs !== null && ms < fromMs) return false;
        if (toMs !== null && ms > toMs) return false;
        return true;
      });
    }
    const days = rangePreset === '7d' ? 7 : rangePreset === '30d' ? 30 : 90;
    const cutoff = now - days * 86400000;
    return tickets.filter((t) => new Date(t.createdAt).getTime() >= cutoff);
  }, [tickets, rangePreset, dateFrom, dateTo]);

  const metrics = useTicketMetrics(filteredTickets);

  const teamPerf = useMemo(
    () =>
      itTeam.map((member) => {
        const pool = filteredTickets.filter((t) => t.assignedToId === member.id);
        const completed = pool.filter((t) => t.status === TicketStatus.Completed);
        const pending = pool.length - completed.length;
        const times = completed
          .map((t) => getResolutionMinutes(t.createdAt, t.completedAt))
          .filter((m): m is number => m !== null);
        const avgMins =
          times.length > 0 ? times.reduce((s, v) => s + v, 0) / times.length : 0;
        const sla = calculateSlaCompliancePercent(pool);
        return {
          name: member.name,
          assigned: pool.length,
          completed: completed.length,
          pending,
          avgMins,
          sla,
        };
      }),
    [itTeam, filteredTickets]
  );

  const monthlyTrend = useMemo(() => {
    const map = new Map<string, {label: string; raised: number; resolved: number; order: number}>();
    filteredTickets.forEach((t) => {
      const d = new Date(t.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const label = d.toLocaleDateString('en-IN', {month: 'short', year: 'numeric'});
      const existing = map.get(key) ?? {
        label,
        raised: 0,
        resolved: 0,
        order: d.getFullYear() * 12 + d.getMonth(),
      };
      existing.raised += 1;
      if (t.status === TicketStatus.Completed) existing.resolved += 1;
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [filteredTickets]);

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const axisTick = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '8px',
    fontSize: '12px',
  };

  const handleExport = () => {
    exportTicketsToCsv(filteredTickets, 'it-service-desk-report');
    toast.success('Report exported', `Downloaded CSV with ${filteredTickets.length} tickets.`);
  };

  return (
    <div className="space-y-6">
      {/* Header + Date Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Reports &amp; Analytics
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Comprehensive service desk metrics, SLA compliance, department demand, and engineer throughput.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {([
              ['7d', '7 Days'],
              ['30d', '30 Days'],
              ['90d', '90 Days'],
              ['all', 'All Time'],
              ['custom', 'Custom'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRangePreset(key)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  rangePreset === key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {rangePreset === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            From:
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="ml-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            To:
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="ml-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>
        </div>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <KpiCard label="Total Tickets Raised" value={metrics.total} />
        <KpiCard label="Tickets Resolved" value={metrics.completed} accent="green" />
        <KpiCard label="Pending Tickets" value={metrics.active} accent="amber" />
        <KpiCard
          label="Avg Resolution Time"
          value={formatDurationMinutes(metrics.avgResolutionMinutes)}
        />
        <KpiCard
          label="SLA Compliance"
          value={`${metrics.slaCompliance}%`}
          accent={metrics.slaCompliance >= 80 ? 'green' : 'red'}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Monthly Ticket Trends
          </h3>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{top: 8, right: 16, left: -16, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  formatter={(v) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300">{v}</span>
                  )}
                />
                <Line type="monotone" dataKey="raised" name="Raised" stroke="#2563EB" strokeWidth={2.5} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#16A34A" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Department-Wise Volume
          </h3>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.byDepartment} margin={{top: 8, right: 16, left: -16, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Tickets" fill={isDark ? '#3B82F6' : '#0F172A'} radius={[4, 4, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Category-Wise Breakdown
          </h3>
          <div className="mt-4 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.byCategory}
                layout="vertical"
                margin={{top: 0, right: 16, left: 10, bottom: 0}}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="shortName" width={125} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Tickets" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={15} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Priority-Wise Distribution
          </h3>
          <div className="mt-4 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.byPriority} margin={{top: 8, right: 16, left: -16, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="priority" tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{fill: axisTick, fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Tickets" radius={[4, 4, 0, 0]} barSize={44}>
                  {metrics.byPriority.map((p) => (
                    <Cell key={p.priority} fill={p.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Team Member Performance Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            IT Team Member Performance Summary
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-5 py-3">Engineer</th>
                <th className="px-5 py-3 text-right">Assigned</th>
                <th className="px-5 py-3 text-right">Resolved</th>
                <th className="px-5 py-3 text-right">Pending</th>
                <th className="px-5 py-3 text-right">Avg Resolution</th>
                <th className="px-5 py-3 text-right">SLA Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {teamPerf.map((row) => (
                <tr key={row.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">
                    {row.name}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {row.assigned}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                    {row.completed}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-amber-700 dark:text-amber-400">
                    {row.pending}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {formatDurationMinutes(row.avgMins)}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                    {row.sla}%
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
