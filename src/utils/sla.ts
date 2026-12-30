import {SlaPolicy, Ticket, TicketPriority, TicketStatus} from '../types/itsm';
import {formatDurationMinutes} from './formatters';

export interface SlaEvaluation {
  deadline: string;
  elapsedMinutes: number;
  remainingMinutes: number; // negative when breached
  targetMinutes: number;
  isBreached: boolean;
  isApproaching: boolean;
  percentElapsed: number;
  label: string;
  tone: 'met' | 'ok' | 'warning' | 'breached';
}

export function evaluateTicketSla(ticket: Ticket, nowMs: number = Date.now()): SlaEvaluation {
  const createdMs = new Date(ticket.createdAt).getTime();
  const deadlineMs = new Date(ticket.slaDeadline).getTime();
  const targetMinutes = Math.max(1, (deadlineMs - createdMs) / 60000);

  if (ticket.status === TicketStatus.Completed && ticket.completedAt) {
    const completedMs = new Date(ticket.completedAt).getTime();
    const elapsedMinutes = Math.max(0, (completedMs - createdMs) / 60000);
    const remainingMinutes = (deadlineMs - completedMs) / 60000;
    const isBreached = completedMs > deadlineMs;
    return {
      deadline: ticket.slaDeadline,
      elapsedMinutes,
      remainingMinutes,
      targetMinutes,
      isBreached,
      isApproaching: false,
      percentElapsed: Math.min(100, Math.round((elapsedMinutes / targetMinutes) * 100)),
      label: isBreached
        ? `Closed late by ${formatDurationMinutes(Math.abs(remainingMinutes))}`
        : `Met (${formatDurationMinutes(elapsedMinutes)})`,
      tone: isBreached ? 'breached' : 'met',
    };
  }

  const elapsedMinutes = Math.max(0, (nowMs - createdMs) / 60000);
  const remainingMinutes = (deadlineMs - nowMs) / 60000;
  const percentElapsed = Math.min(150, Math.round((elapsedMinutes / targetMinutes) * 100));
  const isBreached = remainingMinutes < 0;
  const isApproaching = !isBreached && remainingMinutes <= targetMinutes * 0.25;

  return {
    deadline: ticket.slaDeadline,
    elapsedMinutes,
    remainingMinutes,
    targetMinutes,
    isBreached,
    isApproaching,
    percentElapsed,
    label: isBreached
      ? `Overdue by ${formatDurationMinutes(Math.abs(remainingMinutes))}`
      : `${formatDurationMinutes(remainingMinutes)} left`,
    tone: isBreached ? 'breached' : isApproaching ? 'warning' : 'ok',
  };
}

export function calculateSlaCompliancePercent(tickets: Ticket[]): number {
  if (tickets.length === 0) return 100;
  const completed = tickets.filter((t) => t.status === TicketStatus.Completed);
  const pool = completed.length > 0 ? completed : tickets;
  const compliant = pool.filter((t) => !evaluateTicketSla(t).isBreached).length;
  return Math.round((compliant / pool.length) * 100);
}

export function getOverdueTickets(tickets: Ticket[]): Ticket[] {
  return tickets.filter(
    (t) => t.status !== TicketStatus.Completed && evaluateTicketSla(t).isBreached
  );
}

export function getPolicyForPriority(policies: SlaPolicy[], priority: TicketPriority): SlaPolicy {
  return (
    policies.find((p) => p.priority === priority) ?? {
      priority,
      firstResponseMinutes: 240,
      resolutionMinutes: 1440,
    }
  );
}

export function computeDeadlines(
  createdAtIso: string,
  priority: TicketPriority,
  policies: SlaPolicy[]
): {firstResponseDeadline: string; slaDeadline: string} {
  const policy = getPolicyForPriority(policies, priority);
  const base = new Date(createdAtIso).getTime();
  return {
    firstResponseDeadline: new Date(base + policy.firstResponseMinutes * 60000).toISOString(),
    slaDeadline: new Date(base + policy.resolutionMinutes * 60000).toISOString(),
  };
}
