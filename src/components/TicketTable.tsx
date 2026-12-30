import {useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Lock,
  Search,
  X,
} from 'lucide-react';
import {
  Ticket,
  TicketFilterState,
  TicketPriority,
  TicketStatus,
  User,
  UserRole,
} from '../types/itsm';
import {CATEGORY_LIST} from '../data/categories';
import {useTheme} from '../context/ThemeContext';
import {formatDateShort, formatDurationMinutes, getResolutionMinutes} from '../utils/formatters';
import {evaluateTicketSla} from '../utils/sla';
import {exportTicketsToCsv} from '../utils/csv';
import {PriorityBadge, StatusBadge} from './Badges';
import {EmptyState} from './Common';

type SortKey =
  | 'id'
  | 'subject'
  | 'createdByName'
  | 'department'
  | 'category'
  | 'priority'
  | 'assignedToName'
  | 'status'
  | 'createdAt'
  | 'updatedAt';

const PRIORITY_RANK: Record<TicketPriority, number> = {
  [TicketPriority.Critical]: 4,
  [TicketPriority.High]: 3,
  [TicketPriority.Medium]: 2,
  [TicketPriority.Low]: 1,
};

interface TicketTableProps {
  tickets: Ticket[];
  currentUser: User;
  itTeam: User[];
  onViewTicket: (ticketId: string) => void;
  onAssignTicket?: (ticketId: string, assigneeId: string) => void;
  onCsvExported?: (count: number) => void;
  initialStatusFilter?: string;
  hideStatusFilter?: boolean;
  hideAssigneeFilter?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  csvPrefix?: string;
}

const DEFAULT_FILTERS: TicketFilterState = {
  search: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  assigneeId: 'all',
  dateFrom: '',
  dateTo: '',
};

export function TicketTable({
  tickets,
  currentUser,
  itTeam,
  onViewTicket,
  onAssignTicket,
  onCsvExported,
  initialStatusFilter = 'all',
  hideStatusFilter = false,
  hideAssigneeFilter = false,
  emptyTitle = 'No matching tickets found',
  emptyDescription = 'Try adjusting your search query or clearing active filters to view tickets.',
  emptyAction,
  csvPrefix = 'it-service-desk-tickets',
}: TicketTableProps) {
  const {tableDensity} = useTheme();
  const [filters, setFilters] = useState<TicketFilterState>({
    ...DEFAULT_FILTERS,
    status: initialStatusFilter,
  });
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const isAdmin = currentUser.role === UserRole.Admin;

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    (!hideStatusFilter && filters.status !== 'all') ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    (!hideAssigneeFilter && filters.assigneeId !== 'all') ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  const filteredAndSorted = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const fromMs = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00`).getTime() : null;
    const toMs = filters.dateTo ? new Date(`${filters.dateTo}T23:59:59`).getTime() : null;

    const list = tickets.filter((t) => {
      if (q) {
        const hay = `${t.id} ${t.subject} ${t.createdByName} ${t.department} ${t.category} ${t.subcategory} ${t.assignedToName ?? 'unassigned'}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (!hideStatusFilter && filters.status !== 'all' && t.status !== filters.status) {
        return false;
      }
      if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
      if (filters.category !== 'all' && t.category !== filters.category) return false;
      if (!hideAssigneeFilter && filters.assigneeId !== 'all') {
        if (filters.assigneeId === 'unassigned') {
          if (t.assignedToId) return false;
        } else if (t.assignedToId !== filters.assigneeId) {
          return false;
        }
      }
      const createdMs = new Date(t.createdAt).getTime();
      if (fromMs !== null && createdMs < fromMs) return false;
      if (toMs !== null && createdMs > toMs) return false;
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'priority':
          cmp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
          break;
        case 'createdAt':
        case 'updatedAt':
          cmp = new Date(a[sortKey]).getTime() - new Date(b[sortKey]).getTime();
          break;
        default: {
          const av = String(a[sortKey] ?? '');
          const bv = String(b[sortKey] ?? '');
          cmp = av.localeCompare(bv);
        }
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [tickets, filters, sortKey, sortDir, hideStatusFilter, hideAssigneeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'createdAt' || key === 'updatedAt' || key === 'priority' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-blue-600 dark:text-blue-400" />
    ) : (
      <ArrowDown className="h-3 w-3 text-blue-600 dark:text-blue-400" />
    );
  };

  const updateFilter = <K extends keyof TicketFilterState>(key: K, value: TicketFilterState[K]) => {
    setFilters((prev) => ({...prev, [key]: value}));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({...DEFAULT_FILTERS, status: hideStatusFilter ? initialStatusFilter : 'all'});
    setPage(1);
  };

  const handleExport = () => {
    exportTicketsToCsv(filteredAndSorted, csvPrefix);
    onCsvExported?.(filteredAndSorted.length);
  };

  const rowPad = tableDensity === 'compact' ? 'py-2' : 'py-3';

  return (
    <div className="space-y-4">
      {/* Toolbar & Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Search ticket ID, subject, user, category..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <X className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={handleExport}
              disabled={filteredAndSorted.length === 0}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {!hideStatusFilter && (
            <select
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Statuses</option>
              {Object.values(TicketStatus).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}

          <select
            value={filters.priority}
            onChange={(e) => updateFilter('priority', e.target.value)}
            aria-label="Filter by priority"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All Priorities</option>
            {Object.values(TicketPriority).map((pr) => (
              <option key={pr} value={pr}>
                {pr}
              </option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All Categories</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {!hideAssigneeFilter && isAdmin && (
            <select
              value={filters.assigneeId}
              onChange={(e) => updateFilter('assigneeId', e.target.value)}
              aria-label="Filter by assignee"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Team Members</option>
              <option value="unassigned">Unassigned Only</option>
              {itTeam.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => updateFilter('dateFrom', e.target.value)}
              aria-label="From date"
              title="Created from date"
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
            <span className="text-xs text-slate-400">–</span>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => updateFilter('dateTo', e.target.value)}
              aria-label="To date"
              title="Created to date"
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {filteredAndSorted.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
              >
                Clear Filters
              </button>
            ) : (
              emptyAction
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('id')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Ticket ID {renderSortIcon('id')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('subject')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Subject {renderSortIcon('subject')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('createdByName')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Raised By {renderSortIcon('createdByName')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('department')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Department {renderSortIcon('department')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('category')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Category {renderSortIcon('category')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('priority')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Priority {renderSortIcon('priority')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('assignedToName')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Assigned To {renderSortIcon('assignedToName')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Status {renderSortIcon('status')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('createdAt')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Created Date {renderSortIcon('createdAt')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('updatedAt')} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900 dark:hover:text-slate-100">
                      Last Updated {renderSortIcon('updatedAt')}
                    </button>
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Resolution Time</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {pageRows.map((t) => {
                  const sla = evaluateTicketSla(t);
                  const resMins = getResolutionMinutes(t.createdAt, t.completedAt);
                  const isOverdue = t.status !== TicketStatus.Completed && sla.isBreached;
                  return (
                    <tr
                      key={t.id}
                      className={`transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40 ${
                        isOverdue ? 'bg-red-50/40 dark:bg-red-950/15' : ''
                      }`}
                    >
                      <td className={`px-4 ${rowPad} whitespace-nowrap font-mono text-xs font-medium text-blue-700 dark:text-blue-400`}>
                        <button
                          type="button"
                          onClick={() => onViewTicket(t.id)}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          {t.isLocked && <Lock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />}
                          {t.id}
                        </button>
                      </td>
                      <td className={`px-4 ${rowPad} max-w-[230px]`}>
                        <button
                          type="button"
                          onClick={() => onViewTicket(t.id)}
                          className="block max-w-full truncate text-left font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                          title={t.subject}
                        >
                          {t.subject}
                        </button>
                        {isOverdue && (
                          <span className="mt-0.5 block text-[11px] font-medium text-red-600 dark:text-red-400 tabular-nums">
                            SLA Breached · {sla.label}
                          </span>
                        )}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap text-slate-700 dark:text-slate-300`}>
                        {t.createdByName}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                        {t.department}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                        {t.category}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                        {isAdmin && onAssignTicket && !t.isLocked ? (
                          <select
                            value={t.assignedToId ?? ''}
                            onChange={(e) => {
                              if (e.target.value) onAssignTicket(t.id, e.target.value);
                            }}
                            aria-label={`Assign ${t.id}`}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <option value="">Unassigned</option>
                            {itTeam.map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={
                              t.assignedToName
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'italic text-slate-400 dark:text-slate-500'
                            }
                          >
                            {t.assignedToName ?? 'Unassigned'}
                          </span>
                        )}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                        <StatusBadge status={t.status} size="xs" />
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-400`}>
                        {formatDateShort(t.createdAt)}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-400`}>
                        {formatDateShort(t.updatedAt)}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap tabular-nums text-slate-700 dark:text-slate-300`}>
                        {resMins !== null ? formatDurationMinutes(resMins) : '—'}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap text-right`}>
                        <button
                          type="button"
                          onClick={() => onViewTicket(t.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-300"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Showing{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {(safePage - 1) * pageSize + 1}
              </span>{' '}
              to{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {Math.min(safePage * pageSize, filteredAndSorted.length)}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {filteredAndSorted.length}
              </span>{' '}
              ticket{filteredAndSorted.length === 1 ? '' : 's'}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="px-2 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
