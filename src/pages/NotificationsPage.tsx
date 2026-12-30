import {useState} from 'react';
import {Bell, CheckCheck, CheckCircle2, ExternalLink} from 'lucide-react';
import {AppRoute} from '../types/itsm';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {formatDateTime, formatRelativeTime} from '../utils/formatters';
import {EmptyState} from '../components/Common';

interface NotificationsPageProps {
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

export function NotificationsPage({onNavigate}: NotificationsPageProps) {
  const {currentUser} = useAuth();
  const {
    getUserNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useItsm();
  const toast = useToast();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  if (!currentUser) return null;

  const all = getUserNotifications(currentUser.id);
  const unreadCount = getUnreadCount(currentUser.id);
  const displayed = filter === 'unread' ? all.filter((n) => !n.isRead) : all;

  const handleMarkAll = () => {
    markAllNotificationsRead(currentUser.id);
    toast.success('All caught up', 'Marked all notifications as read.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Notifications Centre
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'} for {currentUser.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({all.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === 'unread'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All as Read
            </button>
          )}
        </div>
      </div>

      {displayed.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Ticket creation, assignment, status changes, SLA escalations, and completion alerts appear here automatically."
        />
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {displayed.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between ${
                !n.isRead ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </span>
                  {!n.isRead && (
                    <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      New
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {n.message}
                </p>
                <p className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                  {formatRelativeTime(n.createdAt)} · {formatDateTime(n.createdAt)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {n.ticketId && (
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id, currentUser.id);
                      onNavigate('ticket-detail', n.ticketId!);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Open Ticket
                  </button>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id, currentUser.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
