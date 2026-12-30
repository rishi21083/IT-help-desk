import {Ticket} from '../types/itsm';
import {formatDateTime, formatDurationMinutes, getResolutionMinutes} from './formatters';
import {evaluateTicketSla} from './sla';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTicketsToCsv(tickets: Ticket[], filenamePrefix = 'it-service-desk-tickets'): void {
  const headers = [
    'Ticket ID',
    'Subject',
    'Raised By',
    'Employee ID',
    'Department',
    'Location',
    'Category',
    'Subcategory',
    'Priority',
    'Assigned To',
    'Status',
    'SLA Status',
    'Created Date',
    'Last Updated',
    'Completed Date',
    'Resolution Time',
    'Resolution Remarks',
  ];

  const rows = tickets.map((t) => {
    const sla = evaluateTicketSla(t);
    const resMins = getResolutionMinutes(t.createdAt, t.completedAt);
    return [
      t.id,
      t.subject,
      t.createdByName,
      t.employeeId,
      t.department,
      t.location,
      t.category,
      t.subcategory,
      t.priority,
      t.assignedToName ?? 'Unassigned',
      t.status,
      sla.isBreached ? 'Breached' : sla.tone === 'met' ? 'Met' : sla.tone === 'warning' ? 'Approaching' : 'Within SLA',
      formatDateTime(t.createdAt),
      formatDateTime(t.updatedAt),
      formatDateTime(t.completedAt),
      resMins !== null ? formatDurationMinutes(resMins) : 'Pending',
      t.resolutionRemarks ?? '',
    ];
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  downloadCsv(`${filenamePrefix}-${dateTag}.csv`, headers, rows);
}
