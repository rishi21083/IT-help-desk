import {ArrowRight, Bell, CheckCircle2, Lock, PlusCircle} from 'lucide-react';
import {AppRoute, TicketStatus} from '../types/itsm';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useTicketMetrics} from '../hooks/useTicketMetrics';
import {formatDateShort, formatRelativeTime} from '../utils/formatters';
import {EmptyState, KpiCard} from '../components/Common';
import {PriorityBadge, StatusBadge} from '../components/Badges';

interface EmployeeDashboardProps {
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

export function EmployeeDashboard({onNavigate}: EmployeeDashboardProps) {
  const {currentUser} = useAuth();
  const {tickets, getUserNotifications, markNotificationRead} = useItsm();

  const myTickets = currentUser
    ? tickets.filter((t) => t.createdById === currentUser.id)
    : [];
  const metrics = useTicketMetrics(myTickets);
  const myNotifications = currentUser ? getUserNotifications(currentUser.id).slice(0, 5) : [];
  const completedHistory = myTickets
    .filter((t) => t.status === TicketStatus.Completed)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Welcome Banner with Prominent Raise a Ticket CTA */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {currentUser?.department} · {currentUser?.location}
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Hello, {currentUser?.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Need help with hardware, software, VPN, or access? Submit a request and track live resolution updates here.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('raise-ticket')}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
        >
          <PlusCircle className="h-4.5 w-4.5" />
          Raise a Ticket
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Total Tickets Raised"
          value={metrics.total}
          onClick={() => onNavigate('my-tickets')}
        />
        <KpiCard
          label="Active Tickets"
          value={metrics.active}
          accent="blue"
          hint={`${metrics.inProgress} in progress`}
          onClick={() => onNavigate('my-tickets')}
        />
        <KpiCard
          label="On Hold (Action Needed)"
          value={metrics.onHold}
          accent="amber"
          onClick={() => onNavigate('my-tickets')}
        />
        <KpiCard
          label="Completed Tickets"
          value={metrics.completed}
          accent="green"
          onClick={() => onNavigate('my-tickets')}
        />
      </div>

      {/* Recent Tickets + Notifications */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Tickets &amp; Current Status
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tickets raised under your account only
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my-tickets')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4">
            {myTickets.length === 0 ? (
              <EmptyState
                title="No tickets raised yet"
                description="Create your first IT support request to get started."
                action={
                  <button
                    type="button"
                    onClick={() => onNavigate('raise-ticket')}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    Raise a Ticket
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2.5 pr-4">Ticket ID</th>
                      <th className="py-2.5 pr-4">Subject</th>
                      <th className="py-2.5 pr-4">Assigned To</th>
                      <th className="py-2.5 pr-4">Priority</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {myTickets.slice(0, 7).map((t) => (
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
                        <td className="max-w-[230px] py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => onNavigate('ticket-detail', t.id)}
                            className="block truncate text-left font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                          >
                            {t.subject}
                          </button>
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                          {t.assignedToName ?? 'Pending assignment'}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <PriorityBadge priority={t.priority} />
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
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Bell className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Notifications
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {myNotifications.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No notifications yet. Updates appear here when your tickets progress.
              </p>
            ) : (
              myNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (currentUser) markNotificationRead(n.id, currentUser.id);
                    if (n.ticketId) onNavigate('ticket-detail', n.ticketId);
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                    !n.isRead
                      ? 'border-blue-200 bg-blue-50/40 dark:border-blue-900/60 dark:bg-blue-950/20'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {n.title}
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    {n.message}
                  </p>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Resolution History */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Ticket Resolution History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Completed tickets are permanently locked with verified resolution remarks
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {completedHistory.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Completed tickets and their resolution notes will appear here.
            </p>
          ) : (
            completedHistory.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onNavigate('ticket-detail', t.id)}
                className="flex flex-col rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-left transition-colors hover:border-blue-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <Lock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {t.id}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Closed {formatDateShort(t.completedAt)} · {t.assignedToName}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {t.subject}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  {t.resolutionRemarks}
                </p>
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
