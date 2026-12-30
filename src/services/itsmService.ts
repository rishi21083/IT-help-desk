import {
  ActivityLog,
  CommentVisibility,
  CreateTicketInput,
  ItsmDataset,
  Notification,
  NotificationType,
  SlaPolicy,
  Ticket,
  TicketAttachment,
  TicketComment,
  TicketPriority,
  TicketStatus,
  User,
  UserAccountStatus,
  UserRole,
} from '../types/itsm';
import {generateNextTicketId, uid} from '../utils/formatters';
import {computeDeadlines} from '../utils/sla';

/**
 * Pure, API-ready mock service layer.
 * Every mutation returns a new dataset snapshot (or throws a descriptive Error)
 * so this layer can be swapped for REST/GraphQL endpoints without altering UI views.
 */

function assertUnlocked(ticket: Ticket): void {
  if (ticket.isLocked || ticket.status === TicketStatus.Completed) {
    throw new Error('This ticket is completed and permanently locked. No further modifications are allowed.');
  }
}

function addActivity(
  logs: ActivityLog[],
  ticketId: string,
  actor: User,
  action: string,
  details: string,
  timestamp: string
): ActivityLog[] {
  return [
    ...logs,
    {
      id: uid('act'),
      ticketId,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      details,
      timestamp,
    },
  ];
}

function pushNotification(
  list: Notification[],
  recipientId: string,
  ticketId: string | null,
  type: NotificationType,
  title: string,
  message: string,
  createdAt: string
): Notification[] {
  return [
    {
      id: uid('ntf'),
      recipientId,
      ticketId,
      type,
      title,
      message,
      isRead: false,
      createdAt,
    },
    ...list,
  ];
}

export function createTicket(
  dataset: ItsmDataset,
  creator: User,
  input: CreateTicketInput
): {dataset: ItsmDataset; ticket: Ticket} {
  const now = new Date().toISOString();
  const id = generateNextTicketId(dataset.tickets.map((t) => t.id));
  const {firstResponseDeadline, slaDeadline} = computeDeadlines(
    now,
    input.priority,
    dataset.slaPolicies
  );

  const ticket: Ticket = {
    id,
    subject: input.subject.trim(),
    description: input.description.trim(),
    category: input.category,
    subcategory: input.subcategory,
    priority: input.priority,
    status: TicketStatus.Open,
    createdById: creator.id,
    createdByName: creator.name,
    employeeId: input.employeeId.trim(),
    department: input.department,
    location: input.location,
    contactNumber: input.contactNumber.trim(),
    assignedToId: null,
    assignedToName: null,
    createdAt: now,
    updatedAt: now,
    firstRespondedAt: null,
    completedAt: null,
    slaDeadline,
    firstResponseDeadline,
    resolutionRemarks: null,
    isLocked: false,
    attachments: input.attachments,
  };

  let notifications = dataset.notifications;
  const admins = dataset.users.filter(
    (u) => u.role === UserRole.Admin && u.status === UserAccountStatus.Active
  );
  for (const admin of admins) {
    notifications = pushNotification(
      notifications,
      admin.id,
      ticket.id,
      NotificationType.TicketCreated,
      `New ${ticket.priority} Ticket: ${ticket.id}`,
      `${creator.name} raised "${ticket.subject}" in ${ticket.category}.`,
      now
    );
  }

  const activityLogs = addActivity(
    dataset.activityLogs,
    ticket.id,
    creator,
    'Ticket Created',
    `Raised with ${ticket.priority} priority under ${ticket.category} / ${ticket.subcategory}.${
      ticket.attachments.length > 0 ? ` (${ticket.attachments.length} attachment(s) included)` : ''
    }`,
    now
  );

  return {
    ticket,
    dataset: {
      ...dataset,
      tickets: [ticket, ...dataset.tickets],
      activityLogs,
      notifications,
    },
  };
}

export function assignTicket(
  dataset: ItsmDataset,
  actor: User,
  ticketId: string,
  assigneeId: string
): ItsmDataset {
  if (actor.role !== UserRole.Admin) {
    throw new Error('Only Administrators can assign or reassign tickets.');
  }

  const ticket = dataset.tickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Ticket not found.');
  assertUnlocked(ticket);

  const assignee = dataset.users.find(
    (u) => u.id === assigneeId && u.role === UserRole.IT && u.status === UserAccountStatus.Active
  );
  if (!assignee) throw new Error('Selected IT team member is invalid or inactive.');

  const now = new Date().toISOString();
  const isReassign = Boolean(ticket.assignedToId && ticket.assignedToId !== assignee.id);
  const previousAssigneeName = ticket.assignedToName;
  const previousAssigneeId = ticket.assignedToId;

  const updatedTicket: Ticket = {
    ...ticket,
    assignedToId: assignee.id,
    assignedToName: assignee.name,
    status:
      ticket.status === TicketStatus.Open
        ? TicketStatus.Assigned
        : isReassign
        ? TicketStatus.Assigned
        : ticket.status,
    updatedAt: now,
  };

  let notifications = dataset.notifications;
  notifications = pushNotification(
    notifications,
    assignee.id,
    ticket.id,
    isReassign ? NotificationType.TicketReassigned : NotificationType.TicketAssigned,
    isReassign ? `Reassigned to You: ${ticket.id}` : `Assigned to You: ${ticket.id}`,
    `${actor.name} assigned "${ticket.subject}" (${ticket.priority} priority) to your queue.`,
    now
  );

  if (isReassign && previousAssigneeId) {
    notifications = pushNotification(
      notifications,
      previousAssigneeId,
      ticket.id,
      NotificationType.TicketReassigned,
      `Ticket Reassigned: ${ticket.id}`,
      `"${ticket.subject}" was reassigned from you to ${assignee.name}.`,
      now
    );
  }

  notifications = pushNotification(
    notifications,
    ticket.createdById,
    ticket.id,
    isReassign ? NotificationType.TicketReassigned : NotificationType.TicketAssigned,
    `Ticket ${isReassign ? 'Reassigned' : 'Assigned'}: ${ticket.id}`,
    `Your ticket is now assigned to ${assignee.name} from the IT Support team.`,
    now
  );

  const activityLogs = addActivity(
    dataset.activityLogs,
    ticket.id,
    actor,
    isReassign ? 'Ticket Reassigned' : 'Ticket Assigned',
    isReassign
      ? `Reassigned from ${previousAssigneeName} to ${assignee.name}.`
      : `Assigned to ${assignee.name}. Status updated to ${updatedTicket.status}.`,
    now
  );

  return {
    ...dataset,
    tickets: dataset.tickets.map((t) => (t.id === ticketId ? updatedTicket : t)),
    activityLogs,
    notifications,
  };
}

export function changeTicketPriority(
  dataset: ItsmDataset,
  actor: User,
  ticketId: string,
  priority: TicketPriority
): ItsmDataset {
  if (actor.role !== UserRole.Admin) {
    throw new Error('Only Administrators can change ticket priority.');
  }

  const ticket = dataset.tickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Ticket not found.');
  assertUnlocked(ticket);
  if (ticket.priority === priority) return dataset;

  const now = new Date().toISOString();
  const {firstResponseDeadline, slaDeadline} = computeDeadlines(
    ticket.createdAt,
    priority,
    dataset.slaPolicies
  );

  const updatedTicket: Ticket = {
    ...ticket,
    priority,
    firstResponseDeadline,
    slaDeadline,
    updatedAt: now,
  };

  let notifications = dataset.notifications;
  if (ticket.assignedToId) {
    notifications = pushNotification(
      notifications,
      ticket.assignedToId,
      ticket.id,
      NotificationType.StatusChanged,
      `Priority Updated: ${ticket.id}`,
      `Admin changed priority from ${ticket.priority} to ${priority}. SLA deadline recalculated.`,
      now
    );
  }

  const activityLogs = addActivity(
    dataset.activityLogs,
    ticket.id,
    actor,
    'Priority Changed',
    `Updated priority from ${ticket.priority} to ${priority}. SLA target recalculated.`,
    now
  );

  return {
    ...dataset,
    tickets: dataset.tickets.map((t) => (t.id === ticketId ? updatedTicket : t)),
    activityLogs,
    notifications,
  };
}

export function updateTicketStatus(
  dataset: ItsmDataset,
  actor: User,
  ticketId: string,
  newStatus: TicketStatus,
  note?: string,
  resolutionRemarks?: string
): ItsmDataset {
  const ticket = dataset.tickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Ticket not found.');
  assertUnlocked(ticket);

  if (actor.role === UserRole.User) {
    throw new Error('Employees cannot modify ticket status.');
  }

  if (actor.role === UserRole.IT && ticket.assignedToId !== actor.id) {
    throw new Error('You can only update tickets assigned directly to you.');
  }

  if (newStatus === TicketStatus.Completed) {
    if (!resolutionRemarks || resolutionRemarks.trim().length < 10) {
      throw new Error('Please enter detailed resolution remarks (at least 10 characters) before completing the ticket.');
    }
  }

  const now = new Date().toISOString();
  const isCompleted = newStatus === TicketStatus.Completed;
  const previousStatus = ticket.status;

  const updatedTicket: Ticket = {
    ...ticket,
    status: newStatus,
    updatedAt: now,
    firstRespondedAt: ticket.firstRespondedAt ?? now,
    completedAt: isCompleted ? now : ticket.completedAt,
    resolutionRemarks: isCompleted ? resolutionRemarks!.trim() : ticket.resolutionRemarks,
    isLocked: isCompleted,
  };

  let comments = dataset.comments;
  let notifications = dataset.notifications;

  if (note && note.trim()) {
    const comment: TicketComment = {
      id: uid('cmt'),
      ticketId: ticket.id,
      authorId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      body: note.trim(),
      visibility:
        newStatus === TicketStatus.OnHold ? CommentVisibility.Public : CommentVisibility.InternalNote,
      createdAt: now,
    };
    comments = [...comments, comment];
  }

  if (isCompleted) {
    notifications = pushNotification(
      notifications,
      ticket.createdById,
      ticket.id,
      NotificationType.TicketCompleted,
      `Ticket Completed: ${ticket.id}`,
      `Your ticket "${ticket.subject}" has been resolved by ${actor.name} and locked for record keeping.`,
      now
    );

    const admins = dataset.users.filter((u) => u.role === UserRole.Admin);
    for (const admin of admins) {
      notifications = pushNotification(
        notifications,
        admin.id,
        ticket.id,
        NotificationType.TicketCompleted,
        `Resolved & Locked: ${ticket.id}`,
        `${actor.name} marked "${ticket.subject}" as Completed.`,
        now
      );
    }
  } else if (newStatus === TicketStatus.OnHold) {
    notifications = pushNotification(
      notifications,
      ticket.createdById,
      ticket.id,
      NotificationType.InfoRequested,
      `Information Requested: ${ticket.id}`,
      `${actor.name} placed your ticket On Hold.${note ? ` Note: ${note.trim()}` : ''}`,
      now
    );
  } else {
    notifications = pushNotification(
      notifications,
      ticket.createdById,
      ticket.id,
      NotificationType.StatusChanged,
      `Status Updated: ${ticket.id}`,
      `Your ticket status changed from ${previousStatus} to ${newStatus}.`,
      now
    );
  }

  const activityLogs = addActivity(
    dataset.activityLogs,
    ticket.id,
    actor,
    isCompleted ? 'Ticket Completed & Locked' : 'Status Changed',
    isCompleted
      ? `Resolved and permanently locked. Remarks: ${resolutionRemarks!.trim()}`
      : `Changed status from ${previousStatus} to ${newStatus}.${note?.trim() ? ` Note: ${note.trim()}` : ''}`,
    now
  );

  return {
    ...dataset,
    tickets: dataset.tickets.map((t) => (t.id === ticketId ? updatedTicket : t)),
    comments,
    activityLogs,
    notifications,
  };
}

export function addTicketComment(
  dataset: ItsmDataset,
  actor: User,
  ticketId: string,
  body: string,
  visibility: CommentVisibility
): ItsmDataset {
  const ticket = dataset.tickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Ticket not found.');
  assertUnlocked(ticket);

  if (actor.role === UserRole.User && ticket.createdById !== actor.id) {
    throw new Error('You can only comment on your own tickets.');
  }
  if (actor.role === UserRole.IT && ticket.assignedToId !== actor.id) {
    throw new Error('You can only comment on tickets assigned to you.');
  }

  const effectiveVisibility =
    actor.role === UserRole.User ? CommentVisibility.Public : visibility;
  const trimmed = body.trim();
  if (!trimmed) throw new Error('Comment cannot be empty.');

  const now = new Date().toISOString();
  const comment: TicketComment = {
    id: uid('cmt'),
    ticketId: ticket.id,
    authorId: actor.id,
    authorName: actor.name,
    authorRole: actor.role,
    body: trimmed,
    visibility: effectiveVisibility,
    createdAt: now,
  };

  let notifications = dataset.notifications;
  if (effectiveVisibility === CommentVisibility.Public) {
    if (actor.role === UserRole.User && ticket.assignedToId) {
      notifications = pushNotification(
        notifications,
        ticket.assignedToId,
        ticket.id,
        NotificationType.CommentAdded,
        `User Reply: ${ticket.id}`,
        `${actor.name} added a comment on "${ticket.subject}".`,
        now
      );
    } else if (actor.role !== UserRole.User) {
      notifications = pushNotification(
        notifications,
        ticket.createdById,
        ticket.id,
        NotificationType.CommentAdded,
        `Support Update: ${ticket.id}`,
        `${actor.name} commented on your ticket "${ticket.subject}".`,
        now
      );
    }
  }

  const activityLogs = addActivity(
    dataset.activityLogs,
    ticket.id,
    actor,
    effectiveVisibility === CommentVisibility.InternalNote
      ? 'Troubleshooting Note Added'
      : 'Comment Added',
    trimmed.length > 120 ? `${trimmed.slice(0, 117)}...` : trimmed,
    now
  );

  return {
    ...dataset,
    tickets: dataset.tickets.map((t) =>
      t.id === ticketId ? {...t, updatedAt: now} : t
    ),
    comments: [...dataset.comments, comment],
    activityLogs,
    notifications,
  };
}

export function addTicketAttachment(
  dataset: ItsmDataset,
  actor: User,
  ticketId: string,
  attachment: TicketAttachment
): ItsmDataset {
  const ticket = dataset.tickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Ticket not found.');
  assertUnlocked(ticket);

  if (actor.role === UserRole.User && ticket.createdById !== actor.id) {
    throw new Error('You can only upload attachments to your own tickets.');
  }
  if (actor.role === UserRole.IT && ticket.assignedToId !== actor.id) {
    throw new Error('You can only upload attachments to tickets assigned to you.');
  }

  const now = new Date().toISOString();
  const updatedTicket: Ticket = {
    ...ticket,
    attachments: [...ticket.attachments, attachment],
    updatedAt: now,
  };

  const activityLogs = addActivity(
    dataset.activityLogs,
    ticket.id,
    actor,
    'Attachment Uploaded',
    `Added file "${attachment.name}".`,
    now
  );

  return {
    ...dataset,
    tickets: dataset.tickets.map((t) => (t.id === ticketId ? updatedTicket : t)),
    activityLogs,
  };
}

export function markNotificationRead(
  dataset: ItsmDataset,
  notificationId: string,
  userId: string
): ItsmDataset {
  return {
    ...dataset,
    notifications: dataset.notifications.map((n) =>
      n.id === notificationId && n.recipientId === userId ? {...n, isRead: true} : n
    ),
  };
}

export function markAllNotificationsRead(dataset: ItsmDataset, userId: string): ItsmDataset {
  return {
    ...dataset,
    notifications: dataset.notifications.map((n) =>
      n.recipientId === userId ? {...n, isRead: true} : n
    ),
  };
}

export interface UpsertUserInput {
  id?: string;
  name: string;
  username: string;
  password: string;
  role: UserRole;
  employeeId: string;
  department: string;
  location: string;
  phone: string;
  email: string;
  title?: string;
  status: UserAccountStatus;
}

const AVATAR_TONES = [
  'bg-blue-700 text-white',
  'bg-indigo-700 text-white',
  'bg-teal-700 text-white',
  'bg-sky-700 text-white',
  'bg-slate-700 text-white',
  'bg-emerald-700 text-white',
];

export function upsertUser(dataset: ItsmDataset, actor: User, input: UpsertUserInput): ItsmDataset {
  if (actor.role !== UserRole.Admin) {
    throw new Error('Only Administrators can manage user accounts.');
  }

  const normalizedUsername = input.username.trim().toLowerCase();
  const duplicate = dataset.users.find(
    (u) => u.username.toLowerCase() === normalizedUsername && u.id !== input.id
  );
  if (duplicate) {
    throw new Error(`Username "${input.username}" is already in use.`);
  }

  if (input.id) {
    return {
      ...dataset,
      users: dataset.users.map((u) =>
        u.id === input.id
          ? {
              ...u,
              name: input.name.trim(),
              username: normalizedUsername,
              password: input.password || u.password,
              role: input.role,
              employeeId: input.employeeId.trim(),
              department: input.department,
              location: input.location,
              phone: input.phone.trim(),
              email: input.email.trim(),
              title: input.title?.trim() || u.title,
              status: input.status,
            }
          : u
      ),
    };
  }

  const newUser: User = {
    id: uid('usr'),
    name: input.name.trim(),
    username: normalizedUsername,
    password: input.password || 'Welcome@123',
    role: input.role,
    employeeId: input.employeeId.trim(),
    department: input.department,
    location: input.location,
    phone: input.phone.trim(),
    email: input.email.trim(),
    title: input.title?.trim(),
    status: input.status,
    avatarColor: AVATAR_TONES[dataset.users.length % AVATAR_TONES.length],
    createdAt: new Date().toISOString(),
  };

  return {
    ...dataset,
    users: [...dataset.users, newUser],
  };
}

export function toggleUserStatus(
  dataset: ItsmDataset,
  actor: User,
  userId: string
): ItsmDataset {
  if (actor.role !== UserRole.Admin) {
    throw new Error('Only Administrators can activate or deactivate accounts.');
  }
  if (actor.id === userId) {
    throw new Error('You cannot deactivate your own active administrator account.');
  }

  return {
    ...dataset,
    users: dataset.users.map((u) =>
      u.id === userId
        ? {
            ...u,
            status:
              u.status === UserAccountStatus.Active
                ? UserAccountStatus.Inactive
                : UserAccountStatus.Active,
          }
        : u
    ),
  };
}

export function updateOwnProfile(
  dataset: ItsmDataset,
  userId: string,
  updates: {phone: string; location: string; department: string}
): ItsmDataset {
  return {
    ...dataset,
    users: dataset.users.map((u) =>
      u.id === userId
        ? {
            ...u,
            phone: updates.phone.trim(),
            location: updates.location,
            department: updates.department,
          }
        : u
    ),
  };
}

export function updateSlaPolicies(
  dataset: ItsmDataset,
  actor: User,
  policies: SlaPolicy[],
  recalculateActiveTickets: boolean
): ItsmDataset {
  if (actor.role !== UserRole.Admin) {
    throw new Error('Only Administrators can configure SLA policies.');
  }

  const tickets = recalculateActiveTickets
    ? dataset.tickets.map((t) => {
        if (t.status === TicketStatus.Completed) return t;
        const {firstResponseDeadline, slaDeadline} = computeDeadlines(
          t.createdAt,
          t.priority,
          policies
        );
        return {...t, firstResponseDeadline, slaDeadline};
      })
    : dataset.tickets;

  return {
    ...dataset,
    slaPolicies: policies.map((p) => ({...p})),
    tickets,
  };
}
