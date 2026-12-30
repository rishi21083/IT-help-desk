import {FormEvent, useState} from 'react';
import {RotateCcw, Save, ShieldCheck} from 'lucide-react';
import {SlaPolicy, TicketPriority} from '../types/itsm';
import {DEFAULT_SLA_POLICIES} from '../data/seedData';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {formatDurationMinutes} from '../utils/formatters';
import {PriorityBadge} from '../components/Badges';

export function SlaSettingsPage() {
  const {currentUser} = useAuth();
  const {slaPolicies, saveSlaPolicies} = useItsm();
  const toast = useToast();

  const [draft, setDraft] = useState<SlaPolicy[]>(() => slaPolicies.map((p) => ({...p})));
  const [recalculateActive, setRecalculateActive] = useState(true);

  if (!currentUser) return null;

  const updatePolicy = (
    priority: TicketPriority,
    field: 'firstResponseMinutes' | 'resolutionMinutes',
    value: number
  ) => {
    setDraft((prev) =>
      prev.map((p) => (p.priority === priority ? {...p, [field]: Math.max(1, value)} : p))
    );
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    for (const p of draft) {
      if (p.resolutionMinutes < p.firstResponseMinutes) {
        toast.error(
          'Invalid SLA targets',
          `${p.priority} resolution target must be greater than or equal to first response target.`
        );
        return;
      }
    }
    try {
      saveSlaPolicies(currentUser, draft, recalculateActive);
      toast.success(
        'SLA policies saved',
        recalculateActive
          ? 'Deadlines recalculated across all active tickets.'
          : 'New targets will apply to newly created tickets.'
      );
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : 'Unable to save SLA targets.');
    }
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_SLA_POLICIES.map((p) => ({...p})));
    toast.info('Default targets restored', 'Click Save Changes to apply.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          SLA Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Configure demonstration Service Level Agreement response and resolution targets by priority tier.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/40">
          <ShieldCheck className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Priority Response &amp; Resolution Targets
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-3">Priority</th>
                <th className="px-6 py-3">First Response (minutes)</th>
                <th className="px-6 py-3">Preview</th>
                <th className="px-6 py-3">Resolution Target (minutes)</th>
                <th className="px-6 py-3">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {draft.map((policy) => (
                <tr key={policy.priority}>
                  <td className="px-6 py-4">
                    <PriorityBadge priority={policy.priority} />
                  </td>
                  <td className="px-6 py-4">
                    <input
                      type="number"
                      min={1}
                      max={10080}
                      value={policy.firstResponseMinutes}
                      onChange={(e) =>
                        updatePolicy(
                          policy.priority,
                          'firstResponseMinutes',
                          Number.parseInt(e.target.value, 10) || 1
                        )
                      }
                      className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-600 tabular-nums dark:text-slate-300">
                    {formatDurationMinutes(policy.firstResponseMinutes)}
                  </td>
                  <td className="px-6 py-4">
                    <input
                      type="number"
                      min={1}
                      max={43200}
                      value={policy.resolutionMinutes}
                      onChange={(e) =>
                        updatePolicy(
                          policy.priority,
                          'resolutionMinutes',
                          Number.parseInt(e.target.value, 10) || 1
                        )
                      }
                      className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-600 tabular-nums dark:text-slate-300">
                    {formatDurationMinutes(policy.resolutionMinutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-200 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/40">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={recalculateActive}
              onChange={(e) => setRecalculateActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Recalculate SLA deadlines for currently active tickets
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Defaults
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
