import {useCallback, useEffect, useState} from 'react';
import {ShieldAlert} from 'lucide-react';
import {AppRoute, UserRole} from './types/itsm';
import {ThemeProvider} from './context/ThemeContext';
import {ToastProvider, useToast} from './context/ToastContext';
import {ItsmProvider} from './context/ItsmContext';
import {AuthProvider, useAuth} from './context/AuthContext';
import {canAccessRoute} from './auth/rbac';
import {AppLayout} from './layouts/AppLayout';
import {LoginPage} from './pages/LoginPage';
import {AdminDashboard} from './pages/AdminDashboard';
import {EmployeeDashboard} from './pages/EmployeeDashboard';
import {ItDashboard} from './pages/ItDashboard';
import {RaiseTicketPage} from './pages/RaiseTicketPage';
import {TicketListPage} from './pages/TicketListPage';
import {TicketDetailPage} from './pages/TicketDetailPage';
import {ItTeamPage} from './pages/ItTeamPage';
import {UserManagementPage} from './pages/UserManagementPage';
import {ReportsPage} from './pages/ReportsPage';
import {SlaSettingsPage} from './pages/SlaSettingsPage';
import {NotificationsPage} from './pages/NotificationsPage';
import {SettingsPage} from './pages/SettingsPage';
import {ProfilePage} from './pages/ProfilePage';
import {EmptyState} from './components/Common';

const PAGE_TITLES: Record<AppRoute, string> = {
  dashboard: 'Dashboard',
  'all-tickets': 'All Tickets',
  'unassigned-tickets': 'Unassigned Tickets',
  'my-tickets': 'My Tickets',
  'raise-ticket': 'Raise a Ticket',
  'assigned-tickets': 'Assigned Tickets',
  'in-progress-tickets': 'In Progress Tickets',
  'completed-tickets': 'Completed Tickets',
  'ticket-detail': 'Ticket Details',
  'it-team': 'IT Team',
  'user-management': 'User Management',
  reports: 'Reports & Analytics',
  'sla-settings': 'SLA Settings',
  notifications: 'Notifications',
  settings: 'Settings',
  profile: 'My Profile',
};

function AuthenticatedApp() {
  const {currentUser, isAuthenticated} = useAuth();
  const toast = useToast();
  const [activeRoute, setActiveRoute] = useState<AppRoute>('dashboard');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Reset to role dashboard whenever user signs in/out
  useEffect(() => {
    setActiveRoute('dashboard');
    setSelectedTicketId(null);
  }, [currentUser?.id]);

  const handleNavigate = useCallback(
    (route: AppRoute, ticketId?: string) => {
      if (!currentUser) return;
      if (!canAccessRoute(currentUser.role, route)) {
        toast.warning(
          'Access restricted',
          `Your ${currentUser.role} role does not have permission to open that page.`
        );
        return;
      }
      setActiveRoute(route);
      if (ticketId) {
        setSelectedTicketId(ticketId);
      } else if (route !== 'ticket-detail') {
        setSelectedTicketId(null);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [currentUser, toast]
  );

  if (!isAuthenticated || !currentUser) {
    return <LoginPage />;
  }

  const renderContent = () => {
    // Defense-in-depth RBAC guard
    if (!canAccessRoute(currentUser.role, activeRoute)) {
      return (
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5 text-red-600" />}
          title="Unauthorized Route"
          description="You do not have permission to access this module with your current role."
          action={
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Back to Dashboard
            </button>
          }
        />
      );
    }

    switch (activeRoute) {
      case 'dashboard':
        if (currentUser.role === UserRole.Admin) {
          return <AdminDashboard onNavigate={handleNavigate} />;
        }
        if (currentUser.role === UserRole.User) {
          return <EmployeeDashboard onNavigate={handleNavigate} />;
        }
        return <ItDashboard onNavigate={handleNavigate} />;
      case 'all-tickets':
        return <TicketListPage mode="all" onNavigate={handleNavigate} />;
      case 'unassigned-tickets':
        return <TicketListPage mode="unassigned" onNavigate={handleNavigate} />;
      case 'my-tickets':
        return <TicketListPage mode="my" onNavigate={handleNavigate} />;
      case 'assigned-tickets':
        return <TicketListPage mode="assigned" onNavigate={handleNavigate} />;
      case 'in-progress-tickets':
        return <TicketListPage mode="in-progress" onNavigate={handleNavigate} />;
      case 'completed-tickets':
        return <TicketListPage mode="completed" onNavigate={handleNavigate} />;
      case 'raise-ticket':
        return <RaiseTicketPage onNavigate={handleNavigate} />;
      case 'ticket-detail':
        return (
          <TicketDetailPage ticketId={selectedTicketId} onNavigate={handleNavigate} />
        );
      case 'it-team':
        return <ItTeamPage onNavigate={handleNavigate} />;
      case 'user-management':
        return <UserManagementPage />;
      case 'reports':
        return <ReportsPage />;
      case 'sla-settings':
        return <SlaSettingsPage />;
      case 'notifications':
        return <NotificationsPage onNavigate={handleNavigate} />;
      case 'settings':
        return <SettingsPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return null;
    }
  };

  const title =
    activeRoute === 'ticket-detail' && selectedTicketId
      ? `Ticket ${selectedTicketId}`
      : PAGE_TITLES[activeRoute];

  return (
    <AppLayout activeRoute={activeRoute} pageTitle={title} onNavigate={handleNavigate}>
      {renderContent()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ItsmProvider>
          <AuthProvider>
            <AuthenticatedApp />
          </AuthProvider>
        </ItsmProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
