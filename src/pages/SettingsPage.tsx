import {useState} from 'react';
import {Moon, RotateCcw, Sun} from 'lucide-react';
import {useTheme} from '../context/ThemeContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {ConfirmDialog} from '../components/Modal';

export function SettingsPage() {
  const {theme, setTheme, tableDensity, setTableDensity} = useTheme();
  const {resetAllDemoData} = useItsm();
  const toast = useToast();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleReset = () => {
    resetAllDemoData();
    setConfirmResetOpen(false);
    toast.success('Demo data restored', 'Loaded fresh sample tickets, users, SLA policies, and logs.');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Workspace Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize appearance, table density, and manage local demonstration data.
        </p>
      </div>

      {/* Theme */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Color Appearance
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Switch between Light Slate and Dark Mode across all dashboards and data tables.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
              theme === 'light'
                ? 'border-blue-600 bg-blue-50/50 text-blue-900 dark:bg-blue-950/30 dark:text-blue-200'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <Sun className="h-5 w-5" />
            <div>
              <p className="text-sm font-semibold">Light Mode</p>
              <p className="text-xs opacity-75">Crisp slate canvas with navy sidebar</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
              theme === 'dark'
                ? 'border-blue-600 bg-blue-50/50 text-blue-900 dark:bg-blue-950/30 dark:text-blue-200'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <Moon className="h-5 w-5" />
            <div>
              <p className="text-sm font-semibold">Dark Mode</p>
              <p className="text-xs opacity-75">Low-glare dark slate operations view</p>
            </div>
          </button>
        </div>
      </section>

      {/* Table Density */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Ticket Table Density
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Choose spacing comfort for All Tickets and role queue views.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTableDensity('comfortable')}
            className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
              tableDensity === 'comfortable'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            Comfortable
          </button>
          <button
            type="button"
            onClick={() => setTableDensity('compact')}
            className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
              tableDensity === 'compact'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            Compact
          </button>
        </div>
      </section>

      {/* Demo Data Reset */}
      <section className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900/50 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
          Reset Demonstration Data
        </h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Clear all local browser changes and restore the initial 5 demo accounts, default SLA policies, and 28 sample support tickets.
        </p>
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset all demo data?"
        description="This will remove any tickets, comments, SLA edits, or user changes saved in this browser and restore the initial dataset."
        confirmLabel="Yes, Reset Data"
        tone="danger"
        onConfirm={handleReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
