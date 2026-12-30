export enum UserRole {
  Admin = 'Admin',
  User = 'User',
  IT = 'IT',
}

export enum TicketStatus {
  Open = 'Open',
  Assigned = 'Assigned',
  InProgress = 'In Progress',
  OnHold = 'On Hold',
  Completed = 'Completed',
}

export enum TicketPriority {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
  Critical = 'Critical',
}

export enum UserAccountStatus {
  Active = 'Active',
  Inactive = 'Inactive',
}

export enum CommentVisibility {
  Public = 'public',
  InternalNote = 'internal-note',
}

export enum NotificationType {
  TicketCreated = 'ticket_created',
  TicketAssigned = 'ticket_assigned',
  TicketReassigned = 'ticket_reassigned',
  StatusChanged = 'status_changed',
  InfoRequested = 'info_requested',
  SlaApproaching = 'sla_approaching',
  TicketCompleted = 'ticket_completed',
  CommentAdded = 'comment_added',
}

export type ThemeMode = 'light' | 'dark';
export type TableDensity = 'comfortable' | 'compact';

export type AppRoute =
  | 'dashboard'
  | 'all-tickets'
  | 'unassigned-tickets'
  | 'my-tickets'
  | 'raise-ticket'
  | 'assigned-tickets'
  | 'in-progress-tickets'
  | 'completed-tickets'
  | 'ticket-detail'
  | 'it-team'
  | 'user-management'
  | 'reports'
  | 'sla-settings'
  | 'notifications'
  | 'settings'
  | 'profile';

export interface User {
  id: string;
  name: string;
  username: string;
  password: string; // Frontend demo authentication only
  role: UserRole;
  employeeId: string;
  department: string;
  location: string;
  phone: string;
  email: string;
  status: UserAccountStatus;
  avatarColor: string;
  createdAt: string;
  title?: string;
}

export interface TicketAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
  dataUrl?: string;
}

export interface Ticket {
  id: string; // e.g., IT-2027-0001
  subject: string;
  description: string;
  category: string;
  subcategory: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdById: string;
  createdByName: string;
  employeeId: string;
  department: string;
  location: string;
  contactNumber: string;
  assignedToId: string | null;
  assignedToName: string | null;
  createdAt: string;
  updatedAt: string;
  firstRespondedAt: string | null;
  completedAt: string | null;
  slaDeadline: string;
  firstResponseDeadline: string;
  resolutionRemarks: string | null;
  isLocked: boolean;
  attachments: TicketAttachment[];
}

export interface TicketComment {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  visibility: CommentVisibility;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  ticketId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  details: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  ticketId: string | null;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SlaPolicy {
  priority: TicketPriority;
  firstResponseMinutes: number;
  resolutionMinutes: number;
}

export interface ItsmPreferences {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  tableDensity: TableDensity;
}

export interface AuthSession {
  userId: string;
  rememberMe: boolean;
  loggedInAt: string;
}

export interface CreateTicketInput {
  subject: string;
  category: string;
  subcategory: string;
  description: string;
  priority: TicketPriority;
  employeeId: string;
  department: string;
  location: string;
  contactNumber: string;
  attachments: TicketAttachment[];
}

export interface ItsmDataset {
  version: number;
  users: User[];
  tickets: Ticket[];
  comments: TicketComment[];
  activityLogs: ActivityLog[];
  notifications: Notification[];
  slaPolicies: SlaPolicy[];
}

export interface TicketFilterState {
  search: string;
  status: string;
  priority: string;
  category: string;
  assigneeId: string;
  dateFrom: string;
  dateTo: string;
}
