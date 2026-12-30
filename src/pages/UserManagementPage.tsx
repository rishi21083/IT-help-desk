import {FormEvent, useMemo, useState} from 'react';
import {Edit2, Plus, Power, Search} from 'lucide-react';
import {User, UserAccountStatus, UserRole} from '../types/itsm';
import {DEPARTMENTS, OFFICE_LOCATIONS} from '../data/categories';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {getInitials} from '../utils/formatters';
import {AccountStatusLabel} from '../components/Badges';
import {ConfirmDialog, Modal} from '../components/Modal';

export function UserManagementPage() {
  const {currentUser} = useAuth();
  const {users, upsertUser, toggleUserStatus} = useItsm();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [confirmToggleUser, setConfirmToggleUser] = useState<User | null>(null);

  const [form, setForm] = useState({
    name: '',
    username: '',
    password: '',
    role: UserRole.User,
    employeeId: '',
    department: DEPARTMENTS[0],
    location: OFFICE_LOCATIONS[0],
    phone: '',
    email: '',
    title: '',
    status: UserAccountStatus.Active,
  });

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return `${u.name} ${u.username} ${u.employeeId} ${u.department} ${u.email} ${u.location}`
        .toLowerCase()
        .includes(q);
    });
  }, [users, search, roleFilter]);

  if (!currentUser) return null;

  const openAddModal = () => {
    setEditingUser(null);
    setForm({
      name: '',
      username: '',
      password: 'Password@123',
      role: UserRole.User,
      employeeId: `EMP-${Math.floor(3000 + Math.random() * 6999)}`,
      department: DEPARTMENTS[0],
      location: OFFICE_LOCATIONS[0],
      phone: '+91 ',
      email: '',
      title: '',
      status: UserAccountStatus.Active,
    });
    setModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setForm({
      name: u.name,
      username: u.username,
      password: '',
      role: u.role,
      employeeId: u.employeeId,
      department: u.department,
      location: u.location,
      phone: u.phone,
      email: u.email,
      title: u.title ?? '',
      status: u.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    try {
      upsertUser(currentUser, {
        id: editingUser?.id,
        ...form,
      });
      setModalOpen(false);
      toast.success(
        editingUser ? 'User updated' : 'User added',
        `${form.name} has been saved successfully.`
      );
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : 'Unable to save user.');
    }
  };

  const handleConfirmToggle = () => {
    if (!confirmToggleUser) return;
    try {
      toggleUserStatus(currentUser, confirmToggleUser.id);
      const nextStatus =
        confirmToggleUser.status === UserAccountStatus.Active ? 'deactivated' : 'activated';
      toast.success(`Account ${nextStatus}`, `${confirmToggleUser.name} is now ${nextStatus}.`);
    } catch (err) {
      toast.error('Action blocked', err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setConfirmToggleUser(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            User Management
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage employee accounts, IT team members, roles, departments, and account access.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, employee ID, email..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter users by role"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="all">All Roles</option>
          <option value={UserRole.Admin}>Admin</option>
          <option value={UserRole.IT}>IT Team</option>
          <option value={UserRole.User}>Employee</option>
        </select>
      </div>

      {/* Directory Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Office Location</th>
                <th className="px-4 py-3">Email Address</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold ${u.avatarColor}`}
                      >
                        {getInitials(u.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {u.name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">@{u.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                    {u.employeeId}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                    {u.role === UserRole.User ? 'Employee' : u.role === UserRole.IT ? 'IT Team' : 'Admin'}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{u.department}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{u.location}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{u.email}</td>
                  <td className="px-4 py-3">
                    <AccountStatusLabel status={u.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Edit2 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={u.id === currentUser.id}
                        onClick={() => setConfirmToggleUser(u)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                          u.status === UserAccountStatus.Active
                            ? 'border-red-200 bg-white text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-800 dark:text-red-400'
                            : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-slate-800 dark:text-emerald-400'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        {u.status === UserAccountStatus.Active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      <Modal
        open={modalOpen}
        title={editingUser ? `Edit User: ${editingUser.name}` : 'Add New User'}
        subtitle="Configure account details, role permissions, and directory metadata."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({...f, name: e.target.value}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Username *
              </label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm((f) => ({...f, username: e.target.value}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {editingUser ? 'New Password (optional)' : 'Demo Password *'}
              </label>
              <input
                type="text"
                required={!editingUser}
                value={form.password}
                onChange={(e) => setForm((f) => ({...f, password: e.target.value}))}
                placeholder={editingUser ? 'Leave blank to keep current' : ''}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Employee ID *
              </label>
              <input
                type="text"
                required
                value={form.employeeId}
                onChange={(e) => setForm((f) => ({...f, employeeId: e.target.value}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Role *
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({...f, role: e.target.value as UserRole}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={UserRole.User}>Employee (User)</option>
                <option value={UserRole.IT}>IT Team Member</option>
                <option value={UserRole.Admin}>Administrator</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Account Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({...f, status: e.target.value as UserAccountStatus}))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={UserAccountStatus.Active}>Active</option>
                <option value={UserAccountStatus.Inactive}>Inactive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Department *
              </label>
              <select
                value={form.department}
                onChange={(e) => setForm((f) => ({...f, department: e.target.value}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Office Location *
              </label>
              <select
                value={form.location}
                onChange={(e) => setForm((f) => ({...f, location: e.target.value}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {OFFICE_LOCATIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({...f, email: e.target.value}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Contact Number
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({...f, phone: e.target.value}))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {editingUser ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Deactivate/Activate Confirm */}
      <ConfirmDialog
        open={Boolean(confirmToggleUser)}
        title={
          confirmToggleUser?.status === UserAccountStatus.Active
            ? 'Deactivate user account?'
            : 'Reactivate user account?'
        }
        description={
          confirmToggleUser?.status === UserAccountStatus.Active
            ? `${confirmToggleUser?.name} will no longer be able to sign in until reactivated. Historical ticket records will remain intact.`
            : `${confirmToggleUser?.name} will regain sign-in access to their assigned role portal.`
        }
        confirmLabel={
          confirmToggleUser?.status === UserAccountStatus.Active ? 'Deactivate' : 'Activate'
        }
        tone={confirmToggleUser?.status === UserAccountStatus.Active ? 'danger' : 'primary'}
        onConfirm={handleConfirmToggle}
        onCancel={() => setConfirmToggleUser(null)}
      />
    </div>
  );
}
