import {useMemo} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {Mail, MapPin, Phone} from 'lucide-react';
import {AppRoute, TicketStatus, UserRole} from '../types/itsm';
import {useItsm} from '../context/ItsmContext';
import {useTheme} from '../context/ThemeContext';
import {
  formatDurationMinutes,
  getInitials,
  getResolutionMinutes,
} from '../utils/formatters';
import {calculateSlaCompliancePercent, getOverdueTickets} from '../utils/sla';
import {AccountStatusLabel} from '../components/Badges';

interface ItTeamPageProps {
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

export function ItTeamPage({onNavigate}: ItTeamPageProps) {
  const {users, tickets} = useItsm();
  const {theme} = useTheme();
  const isDark = theme === 'dark';

  const teamMembers = useMemo(
    () => users.filter((u) => u.role === UserRole.IT),
    [users]
  );

  const memberMetrics = useMemo(() => {
    return teamMembers.map((member) => {
      const assignedAll = tickets.filter((t) => t.assignedToId === member.id);
      const pending = assignedAll.filter((t) => t.status === TicketStatus.Assigned).length;
      const inProgress = assignedAll.filter((t) => t.status === TicketStatus.InProgress).length;
      const onHold = assignedAll.filter((t) => t.status === TicketStatus.OnHold).length;
      const completedList = assignedAll.filter((t) => t.status === TicketStatus.Completed);
      const overdue = getOverdueTickets(assignedAll).length;
      const resTimes = completedList
        .map((t) => getResolutionMinutes(t.createdAt, t.completedAt))
        .filter((m): m is number => m !== null);
      const avgMinutes =
        resTimes.length > 0
          ? resTimes.reduce((s, v) => s + v, 0) / resTimes.length
          : 0;
      const slaCompliance = calculateSlaCompliancePercent(assignedAll);

      return {
        member,
        total: assignedAll.length,
        active: assignedAll.length - completedList.length,
        pending,
        inProgress,
        onHold,
        completed: completedList.length,
        overdue,
        avgMinutes,
        slaCompliance,
      };
    });
  }, [teamMembers, tickets]);

  const chartData = memberMetrics.map((m) => ({
    name: m.member.name,
    Pending: m.pending,
    'In Progress': m.inProgress,
    'On Hold': m.onHold,
    Completed: m.completed,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            IT Support Team Workload
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monitor active queues, SLA compliance, and resolution efficiency across IT engineers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('user-management')}
          className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Manage Team Accounts
        </button>
      </div>

      {/* Engineer Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {memberMetrics.map((m) => (
          <div
            key={m.member.id}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${m.member.avatarColor}`}
                >
                  {getInitials(m.member.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {m.member.name}
                  </h3>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {m.member.title ?? 'IT Support Engineer'}
                  </p>
                </div>
              </div>
              <AccountStatusLabel status={m.member.status} />
            </div>

            <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <p className="flex items-center gap-2 truncate">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {m.member.email}
              </p>
              <p className="flex items-center gap-2 truncate">
                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {m.member.phone}
              </p>
              <p className="flex items-center gap-2 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {m.member.location}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
              <div>
                <p className="text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {m.active}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Active</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {m.completed}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Completed</p>
              </div>
              <div>
                <p className={`text-lg font-semibold tabular-nums ${m.overdue > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}`}>
                  {m.overdue}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Overdue</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">
                Avg Resolution:{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatDurationMinutes(m.avgMinutes)}
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                SLA:{' '}
                <strong className="font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                  {m.slaCompliance}%
                </strong>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Stacked Workload Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Queue Breakdown by Engineer
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Comparison of pending, active, held, and completed tickets
        </p>
        <div className="mt-4 h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{top: 10, right: 16, left: -16, bottom: 0}}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? '#1E293B' : '#E2E8F0'}
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12}}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11}}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#334155' : '#E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend
                formatter={(v) => (
                  <span className="text-xs text-slate-600 dark:text-slate-300">{v}</span>
                )}
              />
              <Bar dataKey="Pending" stackId="a" fill="#7C3AED" barSize={44} />
              <Bar dataKey="In Progress" stackId="a" fill="#D97706" barSize={44} />
              <Bar dataKey="On Hold" stackId="a" fill="#64748B" barSize={44} />
              <Bar dataKey="Completed" stackId="a" fill="#16A34A" radius={[4, 4, 0, 0]} barSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
