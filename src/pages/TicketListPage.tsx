import {PlusCircle} from 'lucide-react';
import {AppRoute, TicketStatus, UserRole} from '../types/itsm';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {TicketTable} from '../components/TicketTable';

interface TicketListPageProps {
  mode:
    | 'all'
    | 'unassigned'
    | 'my'
    | 'assigned'
    | 'in-progress'
    | 'completed';
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

export function TicketListPage({mode, onNavigate}: TicketListPageProps) {
  const {currentUser} = useAuth();
  const {tickets, itTeam, assignTicket} = useItsm();
  const toast = useToast();

  if (!currentUser) return null;

  let filteredTickets = tickets;
  let heading = 'All Tickets';
  let subtitle = 'Search, filter, assign, and track every support ticket across the organization.';
  let hideStatusFilter = false;
  let hideAssigneeFilter = false;

  switch (mode) {
    case 'unassigned':
      filteredTickets = tickets.filter(
        (t) => !t.assignedToId && t.status !== TicketStatus.Completed
      );
      heading = 'Unassigned Ticket Queue';
      subtitle = 'New incoming requests awaiting assignment to Rishi, Ravi, or Vijay.';
      hideStatusFilter = true;
      hideAssigneeFilter = true;
      break;
    case 'my':
      filteredTickets = tickets.filter((t) => t.createdById === currentUser.id);
      heading = 'My Support Tickets';
      subtitle = 'Track active requests, assigned IT engineers, and historical completed resolutions.';
      hideAssigneeFilter = true;
      break;
    case 'assigned':
      filteredTickets = tickets.filter((t) => t.assignedToId === currentUser.id);
      heading = 'Assigned Tickets';
      subtitle = 'All tickets assigned specifically to your support queue.';
      hideAssigneeFilter = true;
      break;
    case 'in-progress':
      filteredTickets = tickets.filter(
        (t) => t.assignedToId === currentUser.id && t.status === TicketStatus.InProgress
      );
      heading = 'In Progress Tickets';
      subtitle = 'Active tickets you are currently troubleshooting.';
      hideStatusFilter = true;
      hideAssigneeFilter = true;
      break;
    case 'completed':
      filteredTickets = tickets.filter(
        (t) => t.assignedToId === currentUser.id && t.status === TicketStatus.Completed
      );
      heading = 'Completed Tickets';
      subtitle = 'Resolved and permanently locked tickets from your personal history.';
      hideStatusFilter = true;
      hideAssigneeFilter = true;
      break;
    default:
      break;
  }

  const handleAssign = (ticketId: string, assigneeId: string) => {
    try {
      const member = itTeam.find((m) => m.id === assigneeId);
      assignTicket(currentUser, ticketId, assigneeId);
      toast.success('Ticket assigned', `${ticketId} assigned to ${member?.name ?? 'IT Team'}.`);
    } catch (err) {
      toast.error('Assignment failed', err instanceof Error ? err.message : 'Unable to assign.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {heading}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        {currentUser.role === UserRole.User && (
          <button
            type="button"
            onClick={() => onNavigate('raise-ticket')}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" />
            Raise a Ticket
          </button>
        )}
      </div>

      <TicketTable
        tickets={filteredTickets}
        currentUser={currentUser}
        itTeam={itTeam}
        onViewTicket={(id) => onNavigate('ticket-detail', id)}
        onAssignTicket={currentUser.role === UserRole.Admin ? handleAssign : undefined}
        onCsvExported={(count) =>
          toast.success('CSV exported', `Downloaded ${count} ticket record(s).`)
        }
        hideStatusFilter={hideStatusFilter}
        hideAssigneeFilter={hideAssigneeFilter}
        csvPrefix={`it-service-desk-${mode}`}
        emptyTitle={
          mode === 'unassigned'
            ? 'No unassigned tickets'
            : mode === 'in-progress'
            ? 'No tickets in progress'
            : 'No tickets found'
        }
        emptyDescription={
          mode === 'unassigned'
            ? 'Every open ticket has been assigned to an IT team member.'
            : 'Adjust filters or check back when tickets enter this queue.'
        }
        emptyAction={
          currentUser.role === UserRole.User ? (
            <button
              type="button"
              onClick={() => onNavigate('raise-ticket')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Raise a Ticket
            </button>
          ) : undefined
        }
      />
    </div>
  );
}
