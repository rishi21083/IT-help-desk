export const ISSUE_CATEGORIES: Record<string, string[]> = {
  'Laptop / Desktop': [
    'System Slow / Freezing',
    'OS Boot Failure',
    'Battery / Charging Issue',
    'Blue Screen / Crash',
    'New Laptop Setup',
    'Display / Monitor Flicker',
  ],
  'Internet / Network': [
    'Wi-Fi Disconnection',
    'Ethernet Port Dead',
    'Slow Bandwidth',
    'DNS Resolution Failure',
    'Conference Room Network',
  ],
  'Printer / Scanner': [
    'Paper Jam / Feed Error',
    'Toner / Cartridge Replacement',
    'Network Printer Offline',
    'Scanner Not Detected',
    'Driver Configuration',
  ],
  'Email / Outlook': [
    'Unable to Send / Receive',
    'Mailbox Quota Full',
    'Shared Mailbox Access',
    'Outlook Sync / Crash',
    'Distribution List Update',
  ],
  'Software Installation': [
    'Licensed App Request',
    'Version Upgrade',
    'Plugin / Extension Install',
    'Application Error / Crash',
    'Software Removal',
  ],
  'Hardware Issues': [
    'Keyboard / Mouse Fault',
    'Docking Station Issue',
    'Headset / Webcam Fault',
    'External Storage Failure',
    'Replacement Request',
  ],
  'VPN / Remote Access': [
    'VPN Login Failure',
    'Certificate Expired',
    'Frequent Disconnects',
    'MFA Token Sync Issue',
    'Remote Desktop Access',
  ],
  'Microsoft 365': [
    'Teams Audio / Video Issue',
    'OneDrive Sync Failure',
    'SharePoint Permissions',
    'Excel / Word Activation',
    'Power BI Access',
  ],
  'User Access / Password Reset': [
    'Domain Password Reset',
    'Account Locked Out',
    'New Hire Onboarding Access',
    'Role / Folder Permission',
    'SSO Login Issue',
  ],
  'ERP / Business Applications': [
    'SAP / Oracle Login Issue',
    'CRM Access Request',
    'Payroll Portal Error',
    'Reporting Module Timeout',
    'Data Export Failure',
  ],
  Cybersecurity: [
    'Suspicious Phishing Email',
    'Malware / Antivirus Alert',
    'Lost / Stolen Device',
    'USB Access Exception',
    'Unauthorized Login Alert',
  ],
  'Other IT Issues': [
    'General Inquiry',
    'AV / Projector Support',
    'Mobile Device Sync',
    'IT Asset Transfer',
    'Policy Clarification',
  ],
};

export const CATEGORY_LIST = Object.keys(ISSUE_CATEGORIES);

export const DEPARTMENTS = [
  'Finance & Accounting',
  'Human Resources',
  'Sales & Marketing',
  'Operations',
  'Engineering',
  'Legal & Compliance',
  'Procurement',
  'Customer Success',
  'IT Operations',
];

export const OFFICE_LOCATIONS = [
  'Bengaluru HQ - Floor 4',
  'Bengaluru HQ - Floor 6',
  'Mumbai Corporate Hub',
  'Hyderabad Delivery Center',
  'Gurugram Regional Office',
  'Chennai Tech Park',
  'Remote / Hybrid',
];
