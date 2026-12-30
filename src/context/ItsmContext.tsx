import {createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {
  ActivityLog,
  CommentVisibility,
  CreateTicketInput,
  ItsmDataset,
  Notification,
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
import {loadDataset, resetDataset, saveDataset} from '../services/storage';
import * as itsmService from '../services/itsmService';
import {UpsertUserInput} from '../services/itsmService';

interface ItsmContextValue {
  dataset: ItsmDataset;
  users: User[];
  itTeam: User[];
  tickets: Ticket[];
  comments: TicketComment[];
  activityLogs: ActivityLog[];
  notifications: Notification[];
  slaPolicies: SlaPolicy[];
  createTicket: (creator: User, input: CreateTicketInput) => Ticket;
  assignTicket: (actor: User, ticketId: string, assigneeId: string) => void;
  changePriority: (actor: User, ticketId: string, priority: TicketPriority) => void;
  updateStatus: (
    actor: User,
    ticketId: string,
    newStatus: TicketStatus,
    note?: string,
    resolutionRemarks?: string
  ) => void;
  addComment: (
    actor: User,
    ticketId: string,
    body: string,
    visibility: CommentVisibility
  ) => void;
  addAttachment: (actor: User, ticketId: string, attachment: TicketAttachment) => void;
  markNotificationRead: (notificationId: string, userId: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  upsertUser: (actor: User, input: UpsertUserInput) => void;
  toggleUserStatus: (actor: User, userId: string) => void;
  updateOwnProfile: (
    userId: string,
    updates: {phone: string; location: string; department: string}
  ) => void;
  saveSlaPolicies: (actor: User, policies: SlaPolicy[], recalculateActive: boolean) => void;
  resetAllDemoData: () => void;
  getTicketComments: (ticketId: string, viewerRole: UserRole) => TicketComment[];
  getTicketActivity: (ticketId: string) => ActivityLog[];
  getUserNotifications: (userId: string) => Notification[];
  getUnreadCount: (userId: string) => number;
}

const ItsmContext = createContext<ItsmContextValue | null>(null);

export function ItsmProvider({children}: {children: ReactNode}) {
  const [dataset, setDataset] = useState<ItsmDataset>(() => loadDataset());

  useEffect(() => {
    saveDataset(dataset);
  }, [dataset]);

  const itTeam = useMemo(
    () =>
      dataset.users.filter(
        (u) => u.role === UserRole.IT && u.status === UserAccountStatus.Active
      ),
    [dataset.users]
  );

  const createTicket = useCallback(
    (creator: User, input: CreateTicketInput): Ticket => {
      const result = itsmService.createTicket(dataset, creator, input);
      setDataset(result.dataset);
      return result.ticket;
    },
    [dataset]
  );

  const assignTicket = useCallback(
    (actor: User, ticketId: string, assigneeId: string) => {
      const next = itsmService.assignTicket(dataset, actor, ticketId, assigneeId);
      setDataset(next);
    },
    [dataset]
  );

  const changePriority = useCallback(
    (actor: User, ticketId: string, priority: TicketPriority) => {
      const next = itsmService.changeTicketPriority(dataset, actor, ticketId, priority);
      setDataset(next);
    },
    [dataset]
  );

  const updateStatus = useCallback(
    (
      actor: User,
      ticketId: string,
      newStatus: TicketStatus,
      note?: string,
      resolutionRemarks?: string
    ) => {
      const next = itsmService.updateTicketStatus(
        dataset,
        actor,
        ticketId,
        newStatus,
        note,
        resolutionRemarks
      );
      setDataset(next);
    },
    [dataset]
  );

  const addComment = useCallback(
    (actor: User, ticketId: string, body: string, visibility: CommentVisibility) => {
      const next = itsmService.addTicketComment(dataset, actor, ticketId, body, visibility);
      setDataset(next);
    },
    [dataset]
  );

  const addAttachment = useCallback(
    (actor: User, ticketId: string, attachment: TicketAttachment) => {
      const next = itsmService.addTicketAttachment(dataset, actor, ticketId, attachment);
      setDataset(next);
    },
    [dataset]
  );

  const markNotificationRead = useCallback((notificationId: string, userId: string) => {
    setDataset((prev) => itsmService.markNotificationRead(prev, notificationId, userId));
  }, []);

  const markAllNotificationsRead = useCallback((userId: string) => {
    setDataset((prev) => itsmService.markAllNotificationsRead(prev, userId));
  }, []);

  const upsertUser = useCallback(
    (actor: User, input: UpsertUserInput) => {
      const next = itsmService.upsertUser(dataset, actor, input);
      setDataset(next);
    },
    [dataset]
  );

  const toggleUserStatus = useCallback(
    (actor: User, userId: string) => {
      const next = itsmService.toggleUserStatus(dataset, actor, userId);
      setDataset(next);
    },
    [dataset]
  );

  const updateOwnProfile = useCallback(
    (userId: string, updates: {phone: string; location: string; department: string}) => {
      setDataset((prev) => itsmService.updateOwnProfile(prev, userId, updates));
    },
    []
  );

  const saveSlaPolicies = useCallback(
    (actor: User, policies: SlaPolicy[], recalculateActive: boolean) => {
      const next = itsmService.updateSlaPolicies(dataset, actor, policies, recalculateActive);
      setDataset(next);
    },
    [dataset]
  );

  const resetAllDemoData = useCallback(() => {
    const fresh = resetDataset();
    setDataset(fresh);
  }, []);

  const getTicketComments = useCallback(
    (ticketId: string, viewerRole: UserRole) =>
      dataset.comments
        .filter((c) => {
          if (c.ticketId !== ticketId) return false;
          if (viewerRole === UserRole.User && c.visibility === CommentVisibility.InternalNote) {
            return false;
          }
          return true;
        })
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [dataset.comments]
  );

  const getTicketActivity = useCallback(
    (ticketId: string) =>
      dataset.activityLogs
        .filter((a) => a.ticketId === ticketId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [dataset.activityLogs]
  );

  const getUserNotifications = useCallback(
    (userId: string) =>
      dataset.notifications
        .filter((n) => n.recipientId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [dataset.notifications]
  );

  const getUnreadCount = useCallback(
    (userId: string) =>
      dataset.notifications.filter((n) => n.recipientId === userId && !n.isRead).length,
    [dataset.notifications]
  );

  const value: ItsmContextValue = {
    dataset,
    users: dataset.users,
    itTeam,
    tickets: dataset.tickets,
    comments: dataset.comments,
    activityLogs: dataset.activityLogs,
    notifications: dataset.notifications,
    slaPolicies: dataset.slaPolicies,
    createTicket,
    assignTicket,
    changePriority,
    updateStatus,
    addComment,
    addAttachment,
    markNotificationRead,
    markAllNotificationsRead,
    upsertUser,
    toggleUserStatus,
    updateOwnProfile,
    saveSlaPolicies,
    resetAllDemoData,
    getTicketComments,
    getTicketActivity,
    getUserNotifications,
    getUnreadCount,
  };

  return <ItsmContext.Provider value={value}>{children}</ItsmContext.Provider>;
}

export function useItsm(): ItsmContextValue {
  const ctx = useContext(ItsmContext);
  if (!ctx) throw new Error('useItsm must be used within ItsmProvider');
  return ctx;
}
