import {
  ActivityLog,
  CommentVisibility,
  ItsmDataset,
  Notification,
  NotificationType,
  SlaPolicy,
  Ticket,
  TicketComment,
  TicketPriority,
  TicketStatus,
  User,
  UserAccountStatus,
  UserRole,
} from '../types/itsm';

export const DATASET_VERSION = 1;

export const DEFAULT_SLA_POLICIES: SlaPolicy[] = [
  {priority: TicketPriority.Critical, firstResponseMinutes: 15, resolutionMinutes: 240},
  {priority: TicketPriority.High, firstResponseMinutes: 60, resolutionMinutes: 480},
  {priority: TicketPriority.Medium, firstResponseMinutes: 240, resolutionMinutes: 1440},
  {priority: TicketPriority.Low, firstResponseMinutes: 480, resolutionMinutes: 2880},
];

const hoursAgo = (h: number): string => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
const minutesAgo = (m: number): string => new Date(Date.now() - m * 60 * 1000).toISOString();

const addMinutes = (iso: string, mins: number): string =>
  new Date(new Date(iso).getTime() + mins * 60 * 1000).toISOString();

function getPolicyMinutes(priority: TicketPriority, policies: SlaPolicy[]): SlaPolicy {
  return policies.find((p) => p.priority === priority) ?? policies[2];
}

export function buildSeedDataset(): ItsmDataset {
  const users: User[] = [
    {
      id: 'usr-admin',
      name: 'Administrator',
      username: 'admin',
      password: 'Admin@123',
      role: UserRole.Admin,
      employeeId: 'EMP-1001',
      department: 'IT Operations',
      location: 'Bengaluru HQ - Floor 6',
      phone: '+91 98450 11001',
      email: 'admin@enterpriseit.local',
      status: UserAccountStatus.Active,
      avatarColor: 'bg-slate-800 text-white',
      title: 'IT Service Desk Manager',
      createdAt: hoursAgo(24 * 120),
    },
    {
      id: 'usr-emp',
      name: 'Dummy User',
      username: 'user',
      password: 'User@123',
      role: UserRole.User,
      employeeId: 'EMP-2045',
      department: 'Finance & Accounting',
      location: 'Bengaluru HQ - Floor 4',
      phone: '+91 98450 22045',
      email: 'user@enterpriseit.local',
      status: UserAccountStatus.Active,
      avatarColor: 'bg-blue-700 text-white',
      title: 'Senior Financial Analyst',
      createdAt: hoursAgo(24 * 90),
    },
    {
      id: 'usr-rishi',
      name: 'Rishi',
      username: 'rishi',
      password: 'Rishi@123',
      role: UserRole.IT,
      employeeId: 'EMP-1012',
      department: 'IT Operations',
      location: 'Bengaluru HQ - Floor 6',
      phone: '+91 98450 11012',
      email: 'rishi@enterpriseit.local',
      status: UserAccountStatus.Active,
      avatarColor: 'bg-indigo-700 text-white',
      title: 'Systems & Network Engineer',
      createdAt: hoursAgo(24 * 105),
    },
    {
      id: 'usr-ravi',
      name: 'Ravi',
      username: 'ravi',
      password: 'Ravi@123',
      role: UserRole.IT,
      employeeId: 'EMP-1018',
      department: 'IT Operations',
      location: 'Mumbai Corporate Hub',
      phone: '+91 98450 11018',
      email: 'ravi@enterpriseit.local',
      status: UserAccountStatus.Active,
      avatarColor: 'bg-teal-700 text-white',
      title: 'Endpoint & M365 Specialist',
      createdAt: hoursAgo(24 * 98),
    },
    {
      id: 'usr-vijay',
      name: 'Vijay',
      username: 'vijay',
      password: 'Vijay@123',
      role: UserRole.IT,
      employeeId: 'EMP-1024',
      department: 'IT Operations',
      location: 'Hyderabad Delivery Center',
      phone: '+91 98450 11024',
      email: 'vijay@enterpriseit.local',
      status: UserAccountStatus.Active,
      avatarColor: 'bg-sky-700 text-white',
      title: 'Security & ERP Support Lead',
      createdAt: hoursAgo(24 * 85),
    },
  ];

  const slaPolicies = DEFAULT_SLA_POLICIES.map((p) => ({...p}));

  interface SeedSpec {
    num: number;
    subject: string;
    description: string;
    category: string;
    subcategory: string;
    priority: TicketPriority;
    status: TicketStatus;
    assigneeId: string | null;
    createdHoursAgo: number;
    updatedHoursAgo: number;
    firstRespHoursAfter?: number;
    completedHoursAfter?: number;
    resolutionRemarks?: string;
    department?: string;
    location?: string;
  }

  const specs: SeedSpec[] = [
    // Open / Unassigned Tickets (5)
    {
      num: 28,
      subject: 'Corporate VPN fails with certificate validation error',
      description:
        'Unable to connect to the enterprise VPN gateway since morning. Client displays certificate trust validation failure (Code 412) after Windows update.',
      category: 'VPN / Remote Access',
      subcategory: 'Certificate Expired',
      priority: TicketPriority.Critical,
      status: TicketStatus.Open,
      assigneeId: null,
      createdHoursAgo: 1.5,
      updatedHoursAgo: 1.5,
    },
    {
      num: 27,
      subject: 'Suspicious phishing email targeting payroll credentials',
      description:
        'Received an urgent email purporting to be from HR Payroll asking to verify bank details via an external link. Did not click. Need immediate security triage.',
      category: 'Cybersecurity',
      subcategory: 'Suspicious Phishing Email',
      priority: TicketPriority.High,
      status: TicketStatus.Open,
      assigneeId: null,
      createdHoursAgo: 3,
      updatedHoursAgo: 3,
    },
    {
      num: 26,
      subject: 'Requesting Adobe Acrobat Pro license installation',
      description:
        'Need Adobe Acrobat Pro installed on workstation BLR-FIN-214 for quarterly audit PDF redaction and digital signatures.',
      category: 'Software Installation',
      subcategory: 'Licensed App Request',
      priority: TicketPriority.Medium,
      status: TicketStatus.Open,
      assigneeId: null,
      createdHoursAgo: 6,
      updatedHoursAgo: 6,
    },
    {
      num: 25,
      subject: 'Floor 4 east wing printer showing offline status',
      description:
        'The shared HP LaserJet M507 near Finance bay displays offline on all team laptops. Restarting the printer panel did not clear the queue.',
      category: 'Printer / Scanner',
      subcategory: 'Network Printer Offline',
      priority: TicketPriority.Low,
      status: TicketStatus.Open,
      assigneeId: null,
      createdHoursAgo: 9,
      updatedHoursAgo: 9,
    },
    {
      num: 24,
      subject: 'Outlook desktop stuck on "Updating Inbox" since yesterday',
      description:
        'Desktop Outlook client is not syncing emails from the last 18 hours. Webmail works normally, indicating a local OST profile issue.',
      category: 'Email / Outlook',
      subcategory: 'Outlook Sync / Crash',
      priority: TicketPriority.Medium,
      status: TicketStatus.Open,
      assigneeId: null,
      createdHoursAgo: 11,
      updatedHoursAgo: 11,
    },

    // Assigned Tickets (5)
    {
      num: 23,
      subject: 'SAP ERP ledger report export timing out',
      description:
        'Attempting to export Q4 general ledger reconciliation from SAP FI module fails with HTTP 504 timeout after ~45 seconds.',
      category: 'ERP / Business Applications',
      subcategory: 'Reporting Module Timeout',
      priority: TicketPriority.High,
      status: TicketStatus.Assigned,
      assigneeId: 'usr-vijay',
      createdHoursAgo: 10, // Overdue High (8h target)
      updatedHoursAgo: 8.5,
    },
    {
      num: 22,
      subject: 'Laptop battery draining from 100% to 15% in 40 minutes',
      description:
        'Dell Latitude 7440 battery health degraded sharply this week. Laptop shuts down unexpectedly during board review calls when unplugged.',
      category: 'Laptop / Desktop',
      subcategory: 'Battery / Charging Issue',
      priority: TicketPriority.Medium,
      status: TicketStatus.Assigned,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 14,
      updatedHoursAgo: 12,
    },
    {
      num: 21,
      subject: 'Boardroom B Wi-Fi drops every 10 minutes',
      description:
        'During executive presentations, multiple laptops disconnect from Corporate-5G in Boardroom B on Floor 6.',
      category: 'Internet / Network',
      subcategory: 'Conference Room Network',
      priority: TicketPriority.High,
      status: TicketStatus.Assigned,
      assigneeId: 'usr-rishi',
      createdHoursAgo: 3.5,
      updatedHoursAgo: 2.8,
    },
    {
      num: 20,
      subject: 'Need read-write access to Finance Q1 SharePoint workspace',
      description:
        'Manager approved contributor access to the FY27 Finance Planning SharePoint folder for monthly close uploads.',
      category: 'Microsoft 365',
      subcategory: 'SharePoint Permissions',
      priority: TicketPriority.Low,
      status: TicketStatus.Assigned,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 16,
      updatedHoursAgo: 14,
    },
    {
      num: 19,
      subject: 'SSO account locked after password rotation',
      description:
        'Changed domain password this morning and now SSO portal locks out every 15 minutes from a cached mobile device credential.',
      category: 'User Access / Password Reset',
      subcategory: 'Account Locked Out',
      priority: TicketPriority.High,
      status: TicketStatus.Assigned,
      assigneeId: 'usr-vijay',
      createdHoursAgo: 2.5,
      updatedHoursAgo: 2,
    },

    // In Progress Tickets (6)
    {
      num: 18,
      subject: 'Primary firewall VLAN outage affecting Floor 4',
      description:
        'Intermittent packet loss exceeding 35% on Floor 4 switch stack SW-BLR-04B impacting VoIP calls and cloud ERP sessions.',
      category: 'Internet / Network',
      subcategory: 'Slow Bandwidth',
      priority: TicketPriority.Critical,
      status: TicketStatus.InProgress,
      assigneeId: 'usr-rishi',
      createdHoursAgo: 5.5, // Overdue Critical (4h target)
      updatedHoursAgo: 0.4,
      firstRespHoursAfter: 0.2,
    },
    {
      num: 17,
      subject: 'OneDrive failing to sync 240 financial workbook files',
      description:
        'OneDrive displays red sync error icon citing duplicate path conflicts after migrating folders to the new laptop.',
      category: 'Microsoft 365',
      subcategory: 'OneDrive Sync Failure',
      priority: TicketPriority.Medium,
      status: TicketStatus.InProgress,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 20,
      updatedHoursAgo: 1.5,
      firstRespHoursAfter: 1.2,
    },
    {
      num: 16,
      subject: 'Unauthorized login attempt alert from unknown IP',
      description:
        'Microsoft Defender flagged a blocked sign-in attempt from an unfamiliar geographic region. Verifying MFA logs and session tokens.',
      category: 'Cybersecurity',
      subcategory: 'Unauthorized Login Alert',
      priority: TicketPriority.Critical,
      status: TicketStatus.InProgress,
      assigneeId: 'usr-vijay',
      createdHoursAgo: 2.2,
      updatedHoursAgo: 0.5,
      firstRespHoursAfter: 0.15,
    },
    {
      num: 15,
      subject: 'Dual-monitor docking station not detecting HDMI output',
      description:
        'USB-C dock charges laptop properly and USB mouse works, but secondary 27-inch monitor stays in standby mode.',
      category: 'Hardware Issues',
      subcategory: 'Docking Station Issue',
      priority: TicketPriority.Medium,
      status: TicketStatus.InProgress,
      assigneeId: 'usr-rishi',
      createdHoursAgo: 29, // Overdue Medium (24h target)
      updatedHoursAgo: 3,
      firstRespHoursAfter: 2.5,
    },
    {
      num: 14,
      subject: 'Teams microphone muted automatically during client calls',
      description:
        'Built-in headset microphone drops to 0% volume inside Microsoft Teams after Windows 11 audio driver update.',
      category: 'Microsoft 365',
      subcategory: 'Teams Audio / Video Issue',
      priority: TicketPriority.High,
      status: TicketStatus.InProgress,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 6.5,
      updatedHoursAgo: 1.1,
      firstRespHoursAfter: 0.7,
    },
    {
      num: 13,
      subject: 'Payroll portal throwing 403 permission error on payslips',
      description:
        'Unable to view December tax summary statement inside the internal ERP Payroll self-service portal.',
      category: 'ERP / Business Applications',
      subcategory: 'Payroll Portal Error',
      priority: TicketPriority.Low,
      status: TicketStatus.InProgress,
      assigneeId: 'usr-vijay',
      createdHoursAgo: 22,
      updatedHoursAgo: 4,
      firstRespHoursAfter: 3,
    },

    // On Hold Tickets (4)
    {
      num: 12,
      subject: 'Replace faulty mechanical keyboard on desk 4-B18',
      description:
        'Enter and Backspace keys stick intermittently. Awaiting user confirmation of preferred layout (wired vs wireless).',
      category: 'Hardware Issues',
      subcategory: 'Keyboard / Mouse Fault',
      priority: TicketPriority.Low,
      status: TicketStatus.OnHold,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 36,
      updatedHoursAgo: 10,
      firstRespHoursAfter: 3.5,
    },
    {
      num: 11,
      subject: 'Remote Desktop access to staging BI server',
      description:
        'Requesting RDP privileges to BI-STG-02 for year-end variance testing. Pending formal approval email from VP Finance.',
      category: 'VPN / Remote Access',
      subcategory: 'Remote Desktop Access',
      priority: TicketPriority.Medium,
      status: TicketStatus.OnHold,
      assigneeId: 'usr-rishi',
      createdHoursAgo: 30, // Overdue Medium (24h target)
      updatedHoursAgo: 7,
      firstRespHoursAfter: 2,
    },
    {
      num: 10,
      subject: 'USB encrypted drive exception for external auditor',
      description:
        'Need temporary read-only USB mass storage access for statutory audit document handover. Waiting for asset serial number.',
      category: 'Cybersecurity',
      subcategory: 'USB Access Exception',
      priority: TicketPriority.High,
      status: TicketStatus.OnHold,
      assigneeId: 'usr-vijay',
      createdHoursAgo: 18,
      updatedHoursAgo: 5,
      firstRespHoursAfter: 0.6,
    },
    {
      num: 9,
      subject: 'Scanner feeder skewing multi-page vendor invoices',
      description:
        'Network scanner on Floor 4 pulls invoices diagonally causing blank margins. Vendor roller kit ordered; awaiting delivery.',
      category: 'Printer / Scanner',
      subcategory: 'Paper Jam / Feed Error',
      priority: TicketPriority.Low,
      status: TicketStatus.OnHold,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 54,
      updatedHoursAgo: 18,
      firstRespHoursAfter: 4.5,
    },

    // Completed & Permanently Locked Tickets (8)
    {
      num: 8,
      subject: 'Reset expired Active Directory domain password',
      description:
        'Account expired while traveling and unable to access email or Teams on corporate laptop.',
      category: 'User Access / Password Reset',
      subcategory: 'Domain Password Reset',
      priority: TicketPriority.High,
      status: TicketStatus.Completed,
      assigneeId: 'usr-vijay',
      createdHoursAgo: 48,
      updatedHoursAgo: 45,
      firstRespHoursAfter: 0.3,
      completedHoursAfter: 2.5,
      resolutionRemarks:
        'Verified employee identity via secondary HR phone contact. Issued temporary Active Directory password, cleared cached Kerberos tickets, and confirmed successful MFA sign-in.',
    },
    {
      num: 7,
      subject: 'Laptop experiencing random Blue Screen crashes (BSOD)',
      description:
        'System rebooted twice during Excel macro runs showing MEMORY_MANAGEMENT stop code.',
      category: 'Laptop / Desktop',
      subcategory: 'Blue Screen / Crash',
      priority: TicketPriority.Critical,
      status: TicketStatus.Completed,
      assigneeId: 'usr-rishi',
      createdHoursAgo: 72,
      updatedHoursAgo: 69,
      firstRespHoursAfter: 0.15,
      completedHoursAfter: 3.1,
      resolutionRemarks:
        'Ran Windows Memory Diagnostic and minidump analysis; identified corrupted Intel graphics driver conflict. Updated BIOS, rolled out certified GPU driver v31.0.101, and completed 2-hour stress test with zero errors.',
    },
    {
      num: 6,
      subject: 'Shared treasury mailbox missing from Outlook sidebar',
      description:
        'After migrating to the new laptop, the Treasury-AP shared mailbox no longer appears in Outlook.',
      category: 'Email / Outlook',
      subcategory: 'Shared Mailbox Access',
      priority: TicketPriority.Medium,
      status: TicketStatus.Completed,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 96,
      updatedHoursAgo: 88,
      firstRespHoursAfter: 1.5,
      completedHoursAfter: 7.4,
      resolutionRemarks:
        'Re-enabled Exchange Online automapping attribute for the user account on Treasury-AP mailbox, refreshed Outlook profile, and verified send-as permissions.',
    },
    {
      num: 5,
      subject: 'Power BI Desktop upgrade to latest Q4 release',
      description:
        'Current build lacks updated SQL Server connector required for quarterly management dashboards.',
      category: 'Software Installation',
      subcategory: 'Version Upgrade',
      priority: TicketPriority.Low,
      status: TicketStatus.Completed,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 120,
      updatedHoursAgo: 102,
      firstRespHoursAfter: 3,
      completedHoursAfter: 18,
      resolutionRemarks:
        'Deployed approved Power BI Desktop v2.138 via SCCM software center. Verified direct query connectivity to reporting warehouse and retained existing workbook settings.',
    },
    {
      num: 4,
      subject: 'Ethernet wall port 4-A12 not detecting link light',
      description:
        'Plugged laptop directly into desk Ethernet jack for large ERP backup upload; no network connectivity detected.',
      category: 'Internet / Network',
      subcategory: 'Ethernet Port Dead',
      priority: TicketPriority.Medium,
      status: TicketStatus.Completed,
      assigneeId: 'usr-rishi',
      createdHoursAgo: 144,
      updatedHoursAgo: 136,
      firstRespHoursAfter: 1.2,
      completedHoursAfter: 6.8,
      resolutionRemarks:
        'Traced patch panel cable PP-4-12 in IDF closet and found loose keystone termination. Re-punched port, patched to active VLAN 20 switch interface, and confirmed 1 Gbps full-duplex link.',
    },
    {
      num: 3,
      subject: 'Configure MFA authenticator app on replacement phone',
      description:
        'Switched to a new corporate iPhone and lost access to Microsoft Authenticator push approvals.',
      category: 'VPN / Remote Access',
      subcategory: 'MFA Token Sync Issue',
      priority: TicketPriority.High,
      status: TicketStatus.Completed,
      assigneeId: 'usr-vijay',
      createdHoursAgo: 168,
      updatedHoursAgo: 164,
      firstRespHoursAfter: 0.4,
      completedHoursAfter: 3.6,
      resolutionRemarks:
        'Cleared legacy MFA device registration inside Entra ID following manager verification. Assisted employee in re-enrolling new Authenticator device and tested VPN + Outlook login.',
    },
    {
      num: 2,
      subject: 'Projector HDMI adapter missing for town hall demo',
      description:
        'Need USB-C to HDMI adapter and audio calibration for Conference Hall C quarterly briefing.',
      category: 'Other IT Issues',
      subcategory: 'AV / Projector Support',
      priority: TicketPriority.Low,
      status: TicketStatus.Completed,
      assigneeId: 'usr-rishi',
      createdHoursAgo: 210,
      updatedHoursAgo: 204,
      firstRespHoursAfter: 2.1,
      completedHoursAfter: 5.5,
      resolutionRemarks:
        'Supplied certified braided USB-C to HDMI adapter from IT asset pool, tested dual-screen projection resolution at 1080p, and confirmed lapel mic output levels.',
    },
    {
      num: 1,
      subject: 'Excel activation prompt blocking financial model save',
      description:
        'Microsoft Excel opened in unlicensed read-only mode during month-end variance reporting.',
      category: 'Microsoft 365',
      subcategory: 'Excel / Word Activation',
      priority: TicketPriority.Medium,
      status: TicketStatus.Completed,
      assigneeId: 'usr-ravi',
      createdHoursAgo: 264,
      updatedHoursAgo: 256,
      firstRespHoursAfter: 0.9,
      completedHoursAfter: 4.8,
      resolutionRemarks:
        'Cleared stale Office 365 token cache from Windows Credential Manager, re-assigned E5 license seat in M365 admin portal, and verified full read/write editing.',
    },
  ];

  const emp = users.find((u) => u.id === 'usr-emp')!;
  const admin = users.find((u) => u.id === 'usr-admin')!;

  const tickets: Ticket[] = [];
  const comments: TicketComment[] = [];
  const activityLogs: ActivityLog[] = [];
  const notifications: Notification[] = [];

  specs.forEach((s) => {
    const id = `IT-2027-${String(s.num).padStart(4, '0')}`;
    const createdAt = hoursAgo(s.createdHoursAgo);
    const updatedAt = hoursAgo(s.updatedHoursAgo);
    const policy = getPolicyMinutes(s.priority, slaPolicies);
    const slaDeadline = addMinutes(createdAt, policy.resolutionMinutes);
    const firstResponseDeadline = addMinutes(createdAt, policy.firstResponseMinutes);
    const assignee = s.assigneeId ? users.find((u) => u.id === s.assigneeId) ?? null : null;
    const isCompleted = s.status === TicketStatus.Completed;
    const completedAt =
      isCompleted && s.completedHoursAfter !== undefined
        ? addMinutes(createdAt, s.completedHoursAfter * 60)
        : null;
    const firstRespondedAt =
      s.firstRespHoursAfter !== undefined
        ? addMinutes(createdAt, s.firstRespHoursAfter * 60)
        : assignee
        ? addMinutes(createdAt, 45)
        : null;

    tickets.push({
      id,
      subject: s.subject,
      description: s.description,
      category: s.category,
      subcategory: s.subcategory,
      priority: s.priority,
      status: s.status,
      createdById: emp.id,
      createdByName: emp.name,
      employeeId: emp.employeeId,
      department: s.department ?? emp.department,
      location: s.location ?? emp.location,
      contactNumber: emp.phone,
      assignedToId: assignee ? assignee.id : null,
      assignedToName: assignee ? assignee.name : null,
      createdAt,
      updatedAt: completedAt ?? updatedAt,
      firstRespondedAt,
      completedAt,
      slaDeadline,
      firstResponseDeadline,
      resolutionRemarks: s.resolutionRemarks ?? null,
      isLocked: isCompleted,
      attachments: [],
    });

    // Activity: Created
    activityLogs.push({
      id: `act-${s.num}-1`,
      ticketId: id,
      actorId: emp.id,
      actorName: emp.name,
      actorRole: emp.role,
      action: 'Ticket Created',
      details: `Raised with ${s.priority} priority under ${s.category} / ${s.subcategory}.`,
      timestamp: createdAt,
    });

    // Activity: Assigned
    if (assignee) {
      const assignedAt = addMinutes(createdAt, 25);
      activityLogs.push({
        id: `act-${s.num}-2`,
        ticketId: id,
        actorId: admin.id,
        actorName: admin.name,
        actorRole: admin.role,
        action: 'Ticket Assigned',
        details: `Assigned to ${assignee.name} (${assignee.title ?? 'IT Team'}).`,
        timestamp: assignedAt,
      });

      if (s.status === TicketStatus.InProgress || s.status === TicketStatus.OnHold || isCompleted) {
        const startedAt = addMinutes(assignedAt, 35);
        activityLogs.push({
          id: `act-${s.num}-3`,
          ticketId: id,
          actorId: assignee.id,
          actorName: assignee.name,
          actorRole: assignee.role,
          action: 'Status Changed',
          details: 'Moved status from Assigned to In Progress.',
          timestamp: startedAt,
        });

        comments.push({
          id: `cmt-${s.num}-1`,
          ticketId: id,
          authorId: assignee.id,
          authorName: assignee.name,
          authorRole: assignee.role,
          body: 'Initial triage complete. Reviewing system diagnostics and reproducing the issue.',
          visibility: CommentVisibility.InternalNote,
          createdAt: addMinutes(startedAt, 15),
        });
      }

      if (s.status === TicketStatus.OnHold) {
        activityLogs.push({
          id: `act-${s.num}-4`,
          ticketId: id,
          actorId: assignee.id,
          actorName: assignee.name,
          actorRole: assignee.role,
          action: 'Status Changed',
          details: 'Moved status to On Hold awaiting additional user details or vendor parts.',
          timestamp: updatedAt,
        });

        comments.push({
          id: `cmt-${s.num}-2`,
          ticketId: id,
          authorId: assignee.id,
          authorName: assignee.name,
          authorRole: assignee.role,
          body: 'Placed on hold pending additional confirmation. Please reply with any requested details so we can proceed immediately.',
          visibility: CommentVisibility.Public,
          createdAt: updatedAt,
        });
      }

      if (isCompleted && completedAt) {
        activityLogs.push({
          id: `act-${s.num}-5`,
          ticketId: id,
          actorId: assignee.id,
          actorName: assignee.name,
          actorRole: assignee.role,
          action: 'Ticket Completed & Locked',
          details: `Resolved and permanently locked. Remarks: ${s.resolutionRemarks}`,
          timestamp: completedAt,
        });
      }
    }
  });

  // Sort tickets newest first
  tickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Seed realistic unread & read notifications
  notifications.push(
    {
      id: 'ntf-1',
      recipientId: admin.id,
      ticketId: 'IT-2027-0028',
      type: NotificationType.TicketCreated,
      title: 'Critical Unassigned Ticket',
      message: 'IT-2027-0028 ("Corporate VPN fails with certificate validation error") requires assignment.',
      isRead: false,
      createdAt: hoursAgo(1.5),
    },
    {
      id: 'ntf-2',
      recipientId: admin.id,
      ticketId: 'IT-2027-0018',
      type: NotificationType.SlaApproaching,
      title: 'SLA Breached: IT-2027-0018',
      message: 'Critical network ticket assigned to Rishi has exceeded its 4-hour SLA resolution target.',
      isRead: false,
      createdAt: minutesAgo(45),
    },
    {
      id: 'ntf-3',
      recipientId: admin.id,
      ticketId: 'IT-2027-0027',
      type: NotificationType.TicketCreated,
      title: 'New High Priority Ticket',
      message: 'IT-2027-0027 ("Suspicious phishing email targeting payroll credentials") logged by Dummy User.',
      isRead: false,
      createdAt: hoursAgo(3),
    },
    {
      id: 'ntf-4',
      recipientId: 'usr-rishi',
      ticketId: 'IT-2027-0021',
      type: NotificationType.TicketAssigned,
      title: 'Ticket Assigned to You',
      message: 'Admin assigned IT-2027-0021 ("Boardroom B Wi-Fi drops every 10 minutes") to your queue.',
      isRead: false,
      createdAt: hoursAgo(2.8),
    },
    {
      id: 'ntf-5',
      recipientId: 'usr-rishi',
      ticketId: 'IT-2027-0018',
      type: NotificationType.SlaApproaching,
      title: 'SLA Escalation Notice',
      message: 'IT-2027-0018 requires urgent update — SLA resolution target breached.',
      isRead: false,
      createdAt: minutesAgo(40),
    },
    {
      id: 'ntf-6',
      recipientId: 'usr-ravi',
      ticketId: 'IT-2027-0022',
      type: NotificationType.TicketAssigned,
      title: 'New Assignment: IT-2027-0022',
      message: 'Admin assigned "Laptop battery draining from 100% to 15% in 40 minutes" to you.',
      isRead: false,
      createdAt: hoursAgo(12),
    },
    {
      id: 'ntf-7',
      recipientId: 'usr-vijay',
      ticketId: 'IT-2027-0019',
      type: NotificationType.TicketAssigned,
      title: 'High Priority Assignment',
      message: 'IT-2027-0019 ("SSO account locked after password rotation") assigned to you.',
      isRead: false,
      createdAt: hoursAgo(2),
    },
    {
      id: 'ntf-8',
      recipientId: emp.id,
      ticketId: 'IT-2027-0012',
      type: NotificationType.InfoRequested,
      title: 'Additional Information Requested',
      message: 'Ravi placed IT-2027-0012 On Hold pending your preferred keyboard layout.',
      isRead: false,
      createdAt: hoursAgo(10),
    },
    {
      id: 'ntf-9',
      recipientId: emp.id,
      ticketId: 'IT-2027-0008',
      type: NotificationType.TicketCompleted,
      title: 'Ticket Completed: IT-2027-0008',
      message: 'Your password reset ticket has been resolved and permanently closed by Vijay.',
      isRead: true,
      createdAt: hoursAgo(45),
    }
  );

  return {
    version: DATASET_VERSION,
    users,
    tickets,
    comments,
    activityLogs,
    notifications,
    slaPolicies,
  };
}
