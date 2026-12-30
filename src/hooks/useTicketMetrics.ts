import {useMemo} from 'react';
import {Ticket, TicketPriority, TicketStatus} from '../types/itsm';
import {getResolutionMinutes} from '../utils/formatters';
import {calculateSlaCompliancePercent, getOverdueTickets} from '../utils/sla';

export function useTicketMetrics(tickets: Ticket[]) {
  return useMemo(() => {
    const total = tickets.length;
    const open = tickets.filter((t) => t.status === TicketStatus.Open).length;
    const unassigned = tickets.filter(
      (t) => !t.assignedToId && t.status !== TicketStatus.Completed
    ).length;
    const assigned = tickets.filter((t) => t.status === TicketStatus.Assigned).length;
    const inProgress = tickets.filter((t) => t.status === TicketStatus.InProgress).length;
    const onHold = tickets.filter((t) => t.status === TicketStatus.OnHold).length;
    const completed = tickets.filter((t) => t.status === TicketStatus.Completed).length;
    const active = total - completed;
    const overdueTickets = getOverdueTickets(tickets);
    const overdue = overdueTickets.length;

    const resolutionTimes = tickets
      .filter((t) => t.status === TicketStatus.Completed && t.completedAt)
      .map((t) => getResolutionMinutes(t.createdAt, t.completedAt))
      .filter((m): m is number => m !== null);

    const avgResolutionMinutes =
      resolutionTimes.length > 0
        ? resolutionTimes.reduce((sum, m) => sum + m, 0) / resolutionTimes.length
        : 0;

    const slaCompliance = calculateSlaCompliancePercent(tickets);

    const byStatus = [
      {name: TicketStatus.Open, value: open, color: '#2563EB'},
      {name: TicketStatus.Assigned, value: assigned, color: '#7C3AED'},
      {name: TicketStatus.InProgress, value: inProgress, color: '#D97706'},
      {name: TicketStatus.OnHold, value: onHold, color: '#64748B'},
      {name: TicketStatus.Completed, value: completed, color: '#16A34A'},
    ];

    const byPriority = [
      {
        priority: TicketPriority.Critical,
        count: tickets.filter((t) => t.priority === TicketPriority.Critical).length,
        color: '#DC2626',
      },
      {
        priority: TicketPriority.High,
        count: tickets.filter((t) => t.priority === TicketPriority.High).length,
        color: '#EA580C',
      },
      {
        priority: TicketPriority.Medium,
        count: tickets.filter((t) => t.priority === TicketPriority.Medium).length,
        color: '#D97706',
      },
      {
        priority: TicketPriority.Low,
        count: tickets.filter((t) => t.priority === TicketPriority.Low).length,
        color: '#475569',
      },
    ];

    const categoryMap = new Map<string, number>();
    tickets.forEach((t) => {
      categoryMap.set(t.category, (categoryMap.get(t.category) ?? 0) + 1);
    });
    const byCategory = Array.from(categoryMap.entries())
      .map(([name, count]) => ({
        name,
        shortName: name.length > 18 ? `${name.slice(0, 16)}…` : name,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const departmentMap = new Map<string, number>();
    tickets.forEach((t) => {
      departmentMap.set(t.department, (departmentMap.get(t.department) ?? 0) + 1);
    });
    const byDepartment = Array.from(departmentMap.entries())
      .map(([name, count]) => ({name, count}))
      .sort((a, b) => b.count - a.count);

    return {
      total,
      open,
      unassigned,
      assigned,
      inProgress,
      onHold,
      completed,
      active,
      overdue,
      overdueTickets,
      avgResolutionMinutes,
      slaCompliance,
      byStatus,
      byPriority,
      byCategory,
      byDepartment,
    };
  }, [tickets]);
}
