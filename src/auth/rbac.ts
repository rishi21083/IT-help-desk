import {AppRoute, Ticket, User, UserRole} from '../types/itsm';

const ROLE_ALLOWED_ROUTES: Record<UserRole, AppRoute[]> = {
  [UserRole.Admin]: [
    'dashboard',
    'all-tickets',
    'unassigned-tickets',
    'ticket-detail',
    'it-team',
    'user-management',
    'reports',
    'sla-settings',
    'notifications',
    'settings',
    'profile',
  ],
  [UserRole.User]: [
    'dashboard',
    'raise-ticket',
    'my-tickets',
    'ticket-detail',
    'notifications',
    'profile',
  ],
  [UserRole.IT]: [
    'dashboard',
    'assigned-tickets',
    'in-progress-tickets',
    'completed-tickets',
    'ticket-detail',
    'notifications',
    'profile',
  ],
};

export function canAccessRoute(role: UserRole, route: AppRoute): boolean {
  return ROLE_ALLOWED_ROUTES[role].includes(route);
}

export function canViewTicket(user: User, ticket: Ticket): boolean {
  if (user.role === UserRole.Admin) return true;
  if (user.role === UserRole.User) return ticket.createdById === user.id;
  if (user.role === UserRole.IT) return ticket.assignedToId === user.id;
  return false;
}

export function getVisibleTickets(user: User, tickets: Ticket[]): Ticket[] {
  return tickets.filter((t) => canViewTicket(user, t));
}

export function getDefaultRouteForRole(_role: UserRole): AppRoute {
  return 'dashboard';
}
