import {ReactNode, useEffect, useRef, useState} from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Headset,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sun,
  Ticket as TicketIcon,
  UserCircle,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import {AppRoute, UserRole} from '../types/itsm';
import {useAuth} from '../context/AuthContext';
import {useTheme} from '../context/ThemeContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {formatRelativeTime, getInitials} from '../utils/formatters';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
  badgeCount?: number;
}

interface AppLayoutProps {
  activeRoute: AppRoute;
  pageTitle: string;
  onNavigate: (route: AppRoute, ticketId?: string) => void;
  children: ReactNode;
}

export function AppLayout({activeRoute, pageTitle, onNavigate, children}: AppLayoutProps) {
  const {currentUser, logout} = useAuth();
  const {theme, toggleTheme, sidebarCollapsed, toggleSidebar} = useTheme();
  const {
    tickets,
    getUserNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useItsm();
  const toast = useToast();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!currentUser) return null;

  const userNotifications = getUserNotifications(currentUser.id);
  const unreadCount = getUnreadCount(currentUser.id);
  const unassignedCount = tickets.filter(
    (t) => !t.assignedToId && t.status !== 'Completed'
  ).length;
  const myInProgressCount = tickets.filter(
    (t) => t.assignedToId === currentUser.id && t.status === 'In Progress'
  ).length;

  const navItems: NavItem[] =
    currentUser.role === UserRole.Admin
      ? [
          {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
          {id: 'all-tickets', label: 'All Tickets', icon: TicketIcon},
          {
            id: 'unassigned-tickets',
            label: 'Unassigned Tickets',
            icon: Inbox,
            badgeCount: unassignedCount || undefined,
          },
          {id: 'it-team', label: 'IT Team', icon: UsersRound},
          {id: 'user-management', label: 'User Management', icon: Users},
          {id: 'reports', label: 'Reports & Analytics', icon: BarChart3},
          {id: 'sla-settings', label: 'SLA Settings', icon: ShieldCheck},
          {
            id: 'notifications',
            label: 'Notifications',
            icon: Bell,
            badgeCount: unreadCount || undefined,
          },
          {id: 'settings', label: 'Settings', icon: Settings},
        ]
      : currentUser.role === UserRole.User
      ? [
          {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
          {id: 'raise-ticket', label: 'Raise a Ticket', icon: PlusCircle},
          {id: 'my-tickets', label: 'My Tickets', icon: ClipboardList},
          {
            id: 'notifications',
            label: 'Notifications',
            icon: Bell,
            badgeCount: unreadCount || undefined,
          },
          {id: 'profile', label: 'My Profile', icon: UserCircle},
        ]
      : [
          {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
          {id: 'assigned-tickets', label: 'Assigned Tickets', icon: ClipboardList},
          {
            id: 'in-progress-tickets',
            label: 'In Progress',
            icon: Clock,
            badgeCount: myInProgressCount || undefined,
          },
          {id: 'completed-tickets', label: 'Completed Tickets', icon: CheckCircle2},
          {
            id: 'notifications',
            label: 'Notifications',
            icon: Bell,
            badgeCount: unreadCount || undefined,
          },
          {id: 'profile', label: 'My Profile', icon: UserCircle},
        ];

  const handleLogout = () => {
    logout();
    toast.info('Signed out', 'Your session has been securely ended.');
  };

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = (collapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-200">
      {/* Brand Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-slate-800 ${
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex min-w-0 items-center gap-2.5 text-left"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Headset className="h-4.5 w-4.5" />
          </div>
          {(!collapsed || isMobile) && (
            <span className="truncate text-[15px] font-semibold tracking-tight text-white whitespace-nowrap">
              IT Service Desk
            </span>
          )}
        </button>

        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Role Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeRoute === item.id ||
            (activeRoute === 'ticket-detail' &&
              ((item.id === 'all-tickets' && currentUser.role === UserRole.Admin) ||
                (item.id === 'my-tickets' && currentUser.role === UserRole.User) ||
                (item.id === 'assigned-tickets' && currentUser.role === UserRole.IT)));

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {(!collapsed || isMobile) && (
                <>
                  <span className="flex-1 truncate text-left whitespace-nowrap">{item.label}</span>
                  {item.badgeCount !== undefined && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
                      }`}
                    >
                      {item.badgeCount}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer: Collapse + Logout */}
      <div className="shrink-0 space-y-1 border-t border-slate-800 px-3 py-3">
        {!isMobile && (
          <button
            type="button"
            onClick={toggleSidebar}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-100 ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">Collapse Sidebar</span>
              </>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobile ? 'Logout' : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-300 transition-colors hover:bg-red-500/15 hover:text-red-300 ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="whitespace-nowrap">Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Navy Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-slate-800 transition-all duration-200 lg:block ${
          sidebarCollapsed ? 'w-[70px]' : 'w-[248px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] shrink-0 shadow-2xl">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg dark:text-slate-100">
              {pageTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {currentUser.role === UserRole.User && activeRoute !== 'raise-ticket' && (
              <button
                type="button"
                onClick={() => onNavigate('raise-ticket')}
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 sm:inline-flex"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Raise a Ticket
              </button>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications Dropdown */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                aria-label="Open notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Notifications
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {unreadCount} unread
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead(currentUser.id)}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {userNotifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        You are all caught up. No notifications yet.
                      </p>
                    ) : (
                      userNotifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id, currentUser.id);
                            setNotifOpen(false);
                            if (n.ticketId) {
                              onNavigate('ticket-detail', n.ticketId);
                            } else {
                              onNavigate('notifications');
                            }
                          }}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            !n.isRead ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                              <span className="truncate">{n.title}</span>
                              <span className="shrink-0 font-normal text-[11px] text-slate-400 tabular-nums">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                              {n.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate('notifications');
                    }}
                    className="block w-full border-t border-slate-200 bg-slate-50 py-2.5 text-center text-xs font-medium text-blue-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-blue-400 dark:hover:bg-slate-800"
                  >
                    View all notifications
                  </button>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 text-left transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold ${currentUser.avatarColor}`}
                >
                  {getInitials(currentUser.name)}
                </div>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-xs font-semibold leading-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {currentUser.role === UserRole.User ? 'Employee' : currentUser.role === UserRole.IT ? 'IT Team' : 'Admin'}
                  </p>
                </div>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {currentUser.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {currentUser.email}
                    </p>
                  </div>
                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('profile');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <UserCircle className="h-4 w-4 text-slate-400" />
                      My Profile
                    </button>
                    {currentUser.role === UserRole.Admin && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onNavigate('settings');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Settings className="h-4 w-4 text-slate-400" />
                        Settings
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
