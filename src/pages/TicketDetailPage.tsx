import {ChangeEvent, FormEvent, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  MessageSquare,
  Paperclip,
  PauseCircle,
  Play,
  Send,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  AppRoute,
  CommentVisibility,
  TicketAttachment,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../types/itsm';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {canViewTicket} from '../auth/rbac';
import {
  formatDateTime,
  formatDurationMinutes,
  formatFileSize,
  getInitials,
  getResolutionMinutes,
  uid,
} from '../utils/formatters';
import {evaluateTicketSla} from '../utils/sla';
import {PriorityBadge, StatusBadge} from '../components/Badges';
import {EmptyState} from '../components/Common';
import {Modal} from '../components/Modal';

interface TicketDetailPageProps {
  ticketId: string | null;
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

const MAX_FILE_BYTES = 1.5 * 1024 * 1024;

export function TicketDetailPage({ticketId, onNavigate}: TicketDetailPageProps) {
  const {currentUser} = useAuth();
  const {
    tickets,
    itTeam,
    assignTicket,
    changePriority,
    updateStatus,
    addComment,
    addAttachment,
    getTicketComments,
    getTicketActivity,
  } = useItsm();
  const toast = useToast();

  const [commentBody, setCommentBody] = useState('');
  const [commentVisibility, setCommentVisibility] = useState<CommentVisibility>(
    CommentVisibility.Public
  );
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [holdReason, setHoldReason] = useState('');
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [resolutionRemarks, setResolutionRemarks] = useState('');
  const [resolutionError, setResolutionError] = useState('');

  if (!currentUser) return null;

  const ticket = ticketId ? tickets.find((t) => t.id === ticketId) : undefined;

  if (!ticket) {
    return (
      <EmptyState
        title="Ticket not found"
        description="The requested ticket could not be located."
        action={
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Return to Dashboard
          </button>
        }
      />
    );
  }

  if (!canViewTicket(currentUser, ticket)) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-5 w-5 text-red-600" />}
        title="Access Restricted"
        description="You do not have permission to view this ticket under your current role."
        action={
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Go to Dashboard
          </button>
        }
      />
    );
  }

  const sla = evaluateTicketSla(ticket);
  const isLocked = ticket.isLocked || ticket.status === TicketStatus.Completed;
  const isAdmin = currentUser.role === UserRole.Admin;
  const isAssignedIt =
    currentUser.role === UserRole.IT && ticket.assignedToId === currentUser.id;
  const isCreator =
    currentUser.role === UserRole.User && ticket.createdById === currentUser.id;

  const canComment = !isLocked && (isAdmin || isAssignedIt || isCreator);
  const canUpload = !isLocked && (isAdmin || isAssignedIt || isCreator);

  const visibleComments = getTicketComments(ticket.id, currentUser.role);
  const activity = getTicketActivity(ticket.id);
  const resMins = getResolutionMinutes(ticket.createdAt, ticket.completedAt);

  const backRoute: AppRoute =
    currentUser.role === UserRole.Admin
      ? 'all-tickets'
      : currentUser.role === UserRole.User
      ? 'my-tickets'
      : 'assigned-tickets';

  const handleAssignChange = (assigneeId: string) => {
    if (!assigneeId) return;
    try {
      const member = itTeam.find((m) => m.id === assigneeId);
      assignTicket(currentUser, ticket.id, assigneeId);
      toast.success('Assignment updated', `${ticket.id} assigned to ${member?.name}.`);
    } catch (err) {
      toast.error('Unable to assign', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handlePriorityChange = (priority: TicketPriority) => {
    try {
      changePriority(currentUser, ticket.id, priority);
      toast.success('Priority updated', `Changed to ${priority}. SLA target recalculated.`);
    } catch (err) {
      toast.error('Unable to update', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleStartWork = () => {
    try {
      updateStatus(
        currentUser,
        ticket.id,
        TicketStatus.InProgress,
        'Started active investigation and troubleshooting.'
      );
      toast.success('Status updated', `${ticket.id} is now In Progress.`);
    } catch (err) {
      toast.error('Action failed', err instanceof Error ? err.message : 'Unable to update.');
    }
  };

  const handleConfirmHold = (e: FormEvent) => {
    e.preventDefault();
    if (!holdReason.trim()) return;
    try {
      updateStatus(currentUser, ticket.id, TicketStatus.OnHold, holdReason.trim());
      setHoldReason('');
      setHoldModalOpen(false);
      toast.info('Ticket placed On Hold', 'The employee has been notified for more details.');
    } catch (err) {
      toast.error('Action failed', err instanceof Error ? err.message : 'Unable to update.');
    }
  };

  const handleConfirmComplete = (e: FormEvent) => {
    e.preventDefault();
    if (resolutionRemarks.trim().length < 10) {
      setResolutionError('Please enter at least 10 characters describing the resolution.');
      return;
    }
    try {
      updateStatus(
        currentUser,
        ticket.id,
        TicketStatus.Completed,
        undefined,
        resolutionRemarks.trim()
      );
      setResolutionRemarks('');
      setResolutionError('');
      setCompleteModalOpen(false);
      toast.success(
        'Ticket completed & locked',
        `${ticket.id} is now permanently read-only for all roles.`
      );
    } catch (err) {
      toast.error('Action failed', err instanceof Error ? err.message : 'Unable to complete.');
    }
  };

  const handleAddComment = (e: FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      addComment(
        currentUser,
        ticket.id,
        commentBody,
        currentUser.role === UserRole.User ? CommentVisibility.Public : commentVisibility
      );
      setCommentBody('');
      toast.success(
        commentVisibility === CommentVisibility.InternalNote && currentUser.role !== UserRole.User
          ? 'Troubleshooting note added'
          : 'Comment posted'
      );
    } catch (err) {
      toast.error('Unable to post', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.warning('File too large', 'Attachments must be 1.5 MB or smaller in this demo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const attachment: TicketAttachment = {
        id: uid('att'),
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        uploadedBy: currentUser.id,
        uploadedByName: currentUser.name,
        uploadedAt: new Date().toISOString(),
        dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
      };
      try {
        addAttachment(currentUser, ticket.id, attachment);
        toast.success('Attachment added', file.name);
      } catch (err) {
        toast.error('Upload blocked', err instanceof Error ? err.message : 'Unable to attach file.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <button
        type="button"
        onClick={() => onNavigate(backRoute)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to tickets
      </button>

      {/* Permanently Locked Banner */}
      {isLocked && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-start dark:border-emerald-800/70 dark:bg-emerald-950/30">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Lock className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Completed &amp; Permanently Locked
            </h3>
            <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300">
              This ticket was resolved on{' '}
              <span className="font-semibold tabular-nums">
                {formatDateTime(ticket.completedAt)}
              </span>{' '}
              by <span className="font-semibold">{ticket.assignedToName}</span>. Editing, comments, attachments, reassignment, and status changes are permanently disabled for all roles.
            </p>
          </div>
        </div>
      )}

      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
                {ticket.id}
              </span>
              <StatusBadge status={ticket.status} showLock />
              <PriorityBadge priority={ticket.priority} />
              {!isLocked && sla.isBreached && (
                <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
                  <AlertTriangle className="h-3 w-3" />
                  SLA Breached
                </span>
              )}
            </div>
            <h2 className="mt-2.5 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {ticket.subject}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {ticket.category} · {ticket.subcategory} · Created{' '}
              <span className="tabular-nums">{formatDateTime(ticket.createdAt)}</span>
            </p>
          </div>

          {/* Role-Aware Action Controls */}
          {!isLocked && (
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <>
                  <select
                    value={ticket.assignedToId ?? ''}
                    onChange={(e) => handleAssignChange(e.target.value)}
                    aria-label="Assign or reassign ticket"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <option value="">Assign Engineer…</option>
                    {itTeam.map((m) => (
                      <option key={m.id} value={m.id}>
                        {ticket.assignedToId ? `Reassign: ${m.name}` : `Assign: ${m.name}`}
                      </option>
                    ))}
                  </select>

                  <select
                    value={ticket.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as TicketPriority)}
                    aria-label="Change ticket priority"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {Object.values(TicketPriority).map((p) => (
                      <option key={p} value={p}>
                        Priority: {p}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {isAssignedIt && (
                <>
                  {(ticket.status === TicketStatus.Assigned ||
                    ticket.status === TicketStatus.OnHold) && (
                    <button
                      type="button"
                      onClick={handleStartWork}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {ticket.status === TicketStatus.Assigned ? 'Accept & Start Work' : 'Resume Work'}
                    </button>
                  )}

                  {ticket.status === TicketStatus.InProgress && (
                    <button
                      type="button"
                      onClick={() => setHoldModalOpen(true)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      Place On Hold
                    </button>
                  )}

                  {(ticket.status === TicketStatus.InProgress ||
                    ticket.status === TicketStatus.Assigned ||
                    ticket.status === TicketStatus.OnHold) && (
                    <button
                      type="button"
                      onClick={() => {
                        setResolutionError('');
                        setCompleteModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Completed
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Description, Resolution, Attachments, Comments */}
        <div className="space-y-6 xl:col-span-8">
          {/* Issue Description */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Issue Description
            </h3>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {ticket.description}
            </p>
          </section>

          {/* Resolution Remarks (when completed) */}
          {ticket.resolutionRemarks && (
            <section className="rounded-xl border border-emerald-200 bg-white p-6 dark:border-emerald-800/70 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Resolution Remarks
                </h3>
                <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  Completed {formatDateTime(ticket.completedAt)}
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {ticket.resolutionRemarks}
              </p>
            </section>
          )}

          {/* Attachments */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Paperclip className="h-4 w-4 text-slate-400" />
                Attachments ({ticket.attachments.length})
              </h3>
              {canUpload && (
                <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  Upload File
                  <input type="file" onChange={handleFileUpload} className="sr-only" />
                </label>
              )}
            </div>

            {ticket.attachments.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                No files have been attached to this ticket.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {ticket.attachments.map((att) => (
                  <li
                    key={att.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {att.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatFileSize(att.size)} · Uploaded by {att.uploadedByName} ·{' '}
                        {formatDateTime(att.uploadedAt)}
                      </p>
                    </div>
                    {att.dataUrl && (
                      <a
                        href={att.dataUrl}
                        download={att.name}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Comments & Troubleshooting Notes */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <MessageSquare className="h-4 w-4 text-slate-400" />
              Comments &amp; Notes ({visibleComments.length})
            </h3>

            <div className="mt-4 space-y-3">
              {visibleComments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No comments yet. Updates and troubleshooting notes will appear here.
                </p>
              ) : (
                visibleComments.map((c) => {
                  const isInternal = c.visibility === CommentVisibility.InternalNote;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-lg border p-4 ${
                        isInternal
                          ? 'border-amber-200 bg-amber-50/50 dark:border-amber-800/60 dark:bg-amber-950/20'
                          : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-[10px] font-semibold text-white dark:bg-slate-700">
                            {getInitials(c.authorName)}
                          </span>
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {c.authorName}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {c.authorRole === UserRole.User ? 'Employee' : c.authorRole}
                            {isInternal ? ' · Internal Troubleshooting Note' : ''}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {formatDateTime(c.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {c.body}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {canComment ? (
              <form onSubmit={handleAddComment} className="mt-5 space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                {currentUser.role !== UserRole.User && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCommentVisibility(CommentVisibility.Public)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        commentVisibility === CommentVisibility.Public
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Reply to Employee
                    </button>
                    <button
                      type="button"
                      onClick={() => setCommentVisibility(CommentVisibility.InternalNote)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        commentVisibility === CommentVisibility.InternalNote
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Internal Troubleshooting Note
                    </button>
                  </div>
                )}
                <textarea
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={
                    commentVisibility === CommentVisibility.InternalNote &&
                    currentUser.role !== UserRole.User
                      ? 'Add internal troubleshooting notes (hidden from employee)…'
                      : 'Write a comment or update…'
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!commentBody.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Post {commentVisibility === CommentVisibility.InternalNote && currentUser.role !== UserRole.User ? 'Note' : 'Comment'}
                  </button>
                </div>
              </form>
            ) : isLocked ? (
              <p className="mt-4 flex items-center gap-1.5 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <Lock className="h-3.5 w-3.5" />
                Comments and uploads are permanently disabled on completed tickets.
              </p>
            ) : null}
          </section>
        </div>

        {/* Right Column: Metadata, SLA Tracker, Chronological Activity Timeline */}
        <div className="space-y-6 xl:col-span-4">
          {/* SLA Status Panel */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              SLA Tracking
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <span
                  className={`font-semibold tabular-nums ${
                    sla.tone === 'breached'
                      ? 'text-red-600 dark:text-red-400'
                      : sla.tone === 'warning'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {sla.label}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    sla.tone === 'breached'
                      ? 'bg-red-600'
                      : sla.tone === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                  }`}
                  style={{width: `${Math.min(100, Math.max(4, sla.percentElapsed))}%`}}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-500 dark:text-slate-400">SLA Deadline</span>
                <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                  {formatDateTime(ticket.slaDeadline)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Time Elapsed</span>
                <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                  {formatDurationMinutes(sla.elapsedMinutes)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Resolution Time</span>
                <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                  {resMins !== null ? formatDurationMinutes(resMins) : 'Pending'}
                </span>
              </div>
            </div>
          </section>

          {/* Employee & Assignment Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <UserCheck className="h-4 w-4 text-slate-400" />
              Ticket Details
            </h3>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Raised By</dt>
                <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                  {ticket.createdByName}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Employee ID</dt>
                <dd className="text-right font-mono text-slate-800 dark:text-slate-200">
                  {ticket.employeeId}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Department</dt>
                <dd className="text-right text-slate-800 dark:text-slate-200">
                  {ticket.department}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Location</dt>
                <dd className="text-right text-slate-800 dark:text-slate-200">
                  {ticket.location}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Contact</dt>
                <dd className="text-right tabular-nums text-slate-800 dark:text-slate-200">
                  {ticket.contactNumber}
                </dd>
              </div>
              <hr className="border-slate-100 dark:border-slate-800" />
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Assigned To</dt>
                <dd className="text-right font-semibold text-slate-900 dark:text-slate-100">
                  {ticket.assignedToName ?? 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Last Updated</dt>
                <dd className="text-right tabular-nums text-slate-700 dark:text-slate-300">
                  {formatDateTime(ticket.updatedAt)}
                </dd>
              </div>
              {ticket.completedAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400">Completed At</dt>
                  <dd className="text-right font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatDateTime(ticket.completedAt)}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Activity History Timeline */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Activity History
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Complete chronological audit log
            </p>
            <ol className="mt-4 space-y-4 border-l border-slate-200 pl-4 dark:border-slate-700">
              {activity.map((entry) => (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600 dark:border-slate-900 dark:bg-blue-400" />
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {entry.action}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    {entry.details}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400 tabular-nums">
                    {entry.actorName} ({entry.actorRole}) · {formatDateTime(entry.timestamp)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* Put On Hold Modal */}
      <Modal
        open={holdModalOpen}
        title="Place Ticket On Hold"
        subtitle={`Request additional information from ${ticket.createdByName} before proceeding.`}
        onClose={() => setHoldModalOpen(false)}
      >
        <form onSubmit={handleConfirmHold} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Information Needed / Hold Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={holdReason}
              onChange={(e) => setHoldReason(e.target.value)}
              placeholder="Explain what information, screenshot, or approval is required from the user…"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setHoldModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              Confirm On Hold
            </button>
          </div>
        </form>
      </Modal>

      {/* Complete & Permanently Lock Ticket Modal */}
      <Modal
        open={completeModalOpen}
        title="Complete & Lock Ticket"
        subtitle={`Marking ${ticket.id} as Completed permanently locks it for all roles.`}
        onClose={() => setCompleteModalOpen(false)}
      >
        <form onSubmit={handleConfirmComplete} className="space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
            Once completed, no comments, attachments, priority changes, or reassignments can be performed on this ticket.
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Mandatory Resolution Remarks <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              value={resolutionRemarks}
              onChange={(e) => {
                setResolutionRemarks(e.target.value);
                setResolutionError('');
              }}
              placeholder="Document the root cause, corrective action taken, and confirmation details…"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {resolutionError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{resolutionError}</p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCompleteModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Lock className="h-3.5 w-3.5" />
              Complete &amp; Lock
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
