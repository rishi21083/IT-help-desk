import {ChangeEvent, FormEvent, useMemo, useState} from 'react';
import {AlertCircle, Paperclip, Send, Trash2, UploadCloud} from 'lucide-react';
import {AppRoute, TicketAttachment, TicketPriority} from '../types/itsm';
import {CATEGORY_LIST, DEPARTMENTS, ISSUE_CATEGORIES, OFFICE_LOCATIONS} from '../data/categories';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useToast} from '../context/ToastContext';
import {
  formatDateTime,
  formatFileSize,
  generateNextTicketId,
  uid,
} from '../utils/formatters';

interface RaiseTicketPageProps {
  onNavigate: (route: AppRoute, ticketId?: string) => void;
}

const MAX_FILE_BYTES = 1.5 * 1024 * 1024;

export function RaiseTicketPage({onNavigate}: RaiseTicketPageProps) {
  const {currentUser} = useAuth();
  const {tickets, createTicket} = useItsm();
  const toast = useToast();

  const nextId = useMemo(
    () => generateNextTicketId(tickets.map((t) => t.id)),
    [tickets]
  );

  const [createdTimestamp] = useState(() => new Date().toISOString());
  const [employeeId, setEmployeeId] = useState(currentUser?.employeeId ?? '');
  const [department, setDepartment] = useState(currentUser?.department ?? DEPARTMENTS[0]);
  const [location, setLocation] = useState(currentUser?.location ?? OFFICE_LOCATIONS[0]);
  const [contactNumber, setContactNumber] = useState(currentUser?.phone ?? '');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [priority, setPriority] = useState<TicketPriority>(TicketPriority.Medium);
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!currentUser) return null;

  const subcategories = category ? ISSUE_CATEGORIES[category] ?? [] : [];

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    setSubcategory('');
    setErrors((prev) => ({...prev, category: '', subcategory: ''}));
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    files.forEach((file) => {
      if (file.size > MAX_FILE_BYTES) {
        toast.warning(
          'File too large',
          `"${file.name}" exceeds the 1.5 MB demo storage limit.`
        );
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const attachment: TicketAttachment = {
          id: uid('att'),
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          uploadedBy: currentUser.id,
          uploadedByName: currentUser.name,
          uploadedAt: new Date().toISOString(),
          dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
        };
        setAttachments((prev) => [...prev, attachment]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!employeeId.trim()) nextErrors.employeeId = 'Employee ID is required.';
    if (!contactNumber.trim()) nextErrors.contactNumber = 'Contact number is required.';
    if (!subject.trim() || subject.trim().length < 5) {
      nextErrors.subject = 'Enter a clear issue subject (minimum 5 characters).';
    }
    if (!category) nextErrors.category = 'Please select an issue category.';
    if (!subcategory) nextErrors.subcategory = 'Please select a subcategory.';
    if (!description.trim() || description.trim().length < 15) {
      nextErrors.description = 'Provide a detailed description (minimum 15 characters).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Incomplete form', 'Please resolve the highlighted validation errors.');
      return;
    }

    const ticket = createTicket(currentUser, {
      subject,
      category,
      subcategory,
      description,
      priority,
      employeeId,
      department,
      location,
      contactNumber,
      attachments,
    });

    toast.success(
      `Ticket ${ticket.id} submitted`,
      'Your request is now Open in the Admin unassigned queue.'
    );
    onNavigate('ticket-detail', ticket.id);
  };

  const inputClass = (field?: string) =>
    `mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 ${
      field && errors[field]
        ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700'
        : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
    }`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Raise a Support Ticket
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Submit your IT issue with as much detail as possible so our team can assign and resolve it promptly.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Auto-populated metadata banner */}
        <div className="grid grid-cols-1 gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Ticket ID (Auto-generated)
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
              {nextId}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Employee Name
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {currentUser.name}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Creation Date &amp; Time
            </p>
            <p className="mt-0.5 text-sm font-medium text-slate-700 tabular-nums dark:text-slate-300">
              {formatDateTime(createdTimestamp)}
            </p>
          </div>
        </div>

        <div className="space-y-6 p-6">
          {/* Employee Information */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Requester Details
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Employee ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => {
                    setEmployeeId(e.target.value);
                    setErrors((prev) => ({...prev, employeeId: ''}));
                  }}
                  className={inputClass('employeeId')}
                />
                {errors.employeeId && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="h-3.5 w-3.5" /> {errors.employeeId}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Contact Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={contactNumber}
                  onChange={(e) => {
                    setContactNumber(e.target.value);
                    setErrors((prev) => ({...prev, contactNumber: ''}));
                  }}
                  placeholder="+91 98XXX XXXXX"
                  className={inputClass('contactNumber')}
                />
                {errors.contactNumber && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="h-3.5 w-3.5" /> {errors.contactNumber}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Department <span className="text-red-500">*</span>
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={inputClass()}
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
                  Office Location <span className="text-red-500">*</span>
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={inputClass()}
                >
                  {OFFICE_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Issue Information */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Issue Details
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Issue Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setErrors((prev) => ({...prev, subject: ''}));
                  }}
                  placeholder="Brief summary of the technical issue"
                  className={inputClass('subject')}
                />
                {errors.subject && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="h-3.5 w-3.5" /> {errors.subject}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Issue Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className={inputClass('category')}
                  >
                    <option value="">Select category…</option>
                    {CATEGORY_LIST.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Issue Subcategory <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={subcategory}
                    disabled={!category}
                    onChange={(e) => {
                      setSubcategory(e.target.value);
                      setErrors((prev) => ({...prev, subcategory: ''}));
                    }}
                    className={`${inputClass('subcategory')} disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    <option value="">{category ? 'Select subcategory…' : 'Choose category first'}</option>
                    {subcategories.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                  {errors.subcategory && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.subcategory}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                    className={inputClass()}
                  >
                    {Object.values(TicketPriority).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Detailed Issue Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setErrors((prev) => ({...prev, description: ''}));
                  }}
                  placeholder="Describe what happened, any error codes shown, affected systems, and steps already tried..."
                  className={inputClass('description')}
                />
                {errors.description && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="h-3.5 w-3.5" /> {errors.description}
                  </p>
                )}
              </div>

              {/* Attachments */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Attachments (optional, max 1.5 MB each)
                </label>
                <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/30 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-blue-600">
                  <UploadCloud className="h-6 w-6 text-slate-400" />
                  <span className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    Click to attach screenshots, logs, or documents
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-400">
                    PNG, JPG, PDF, TXT, DOCX, CSV
                  </span>
                  <input
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>

                {attachments.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {attachments.map((file) => (
                      <li
                        key={file.id}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                            {file.name}
                          </span>
                          <span className="shrink-0 text-slate-400 tabular-nums">
                            {formatFileSize(file.size)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(file.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          aria-label={`Remove ${file.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/40">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <Send className="h-4 w-4" />
            Submit Ticket
          </button>
        </div>
      </form>
    </div>
  );
}
