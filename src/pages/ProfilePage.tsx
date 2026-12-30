import {FormEvent, useState} from 'react';
import {Save} from 'lucide-react';
import {UserRole} from '../types/itsm';
import {DEPARTMENTS, OFFICE_LOCATIONS} from '../data/categories';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {formatDateShort, getInitials} from '../utils/formatters';
import {AccountStatusLabel} from '../components/Badges';

export function ProfilePage() {
  const {currentUser} = useAuth();
  const {updateOwnProfile} = useItsm();
  const toast = useToast();

  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [department, setDepartment] = useState(currentUser?.department ?? DEPARTMENTS[0]);
  const [location, setLocation] = useState(currentUser?.location ?? OFFICE_LOCATIONS[0]);

  if (!currentUser) return null;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateOwnProfile(currentUser.id, {phone, department, location});
    toast.success('Profile updated', 'Your contact details have been saved.');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          My Profile
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          View your account identity and keep your contact information up to date.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-xl text-lg font-semibold ${currentUser.avatarColor}`}
            >
              {getInitials(currentUser.name)}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {currentUser.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentUser.role === UserRole.User ? 'Employee' : currentUser.role === UserRole.IT ? 'IT Team Member' : 'Administrator'}{' '}
                · <span className="font-mono">{currentUser.employeeId}</span>
              </p>
            </div>
          </div>
          <AccountStatusLabel status={currentUser.status} />
        </div>

        <dl className="grid grid-cols-1 gap-4 border-b border-slate-200 py-5 text-xs sm:grid-cols-3 dark:border-slate-800">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Username</dt>
            <dd className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100">
              {currentUser.username}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Corporate Email</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
              {currentUser.email}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Member Since</dt>
            <dd className="mt-1 font-medium tabular-nums text-slate-900 dark:text-slate-100">
              {formatDateShort(currentUser.createdAt)}
            </dd>
          </div>
        </dl>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Contact Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Office Location
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {OFFICE_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
