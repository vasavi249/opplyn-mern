import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { APPLICATION_STAGES, FOLLOWUP_SUGGESTIONS } from '../constants/stages';
import { addDaysToInputDate, toInputDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export default function ApplicationModal({ open, onClose, onSubmit, initialData }) {
  const { user } = useAuth();
  const isEditing = Boolean(initialData?._id);

  const [form, setForm] = useState({
    companyName: '',
    jobRole: '',
    location: 'Remote',
    workMode: 'Hybrid',
    jobType: 'Full-time',
    salaryRange: '',
    jobUrl: '',
    source: 'Company Portal',
    priority: 'Medium',
    status: 'Application Submitted',
    appliedDate: toInputDate(new Date()),
    recruiterName: '',
    recruiterEmail: '',
    notes: '',
    statusNote: '',
    followUpDate: '',
    suggestedIntervalDays: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialData) {
      setForm({
        companyName: initialData.companyName || '',
        jobRole: initialData.jobRole || '',
        location: initialData.location || 'Remote',
        workMode: initialData.workMode || 'Hybrid',
        jobType: initialData.jobType || 'Full-time',
        salaryRange: initialData.salaryRange || '',
        jobUrl: initialData.jobUrl || '',
        source: initialData.source || 'Company Portal',
        priority: initialData.priority || 'Medium',
        status: initialData.status || 'Application Submitted',
        appliedDate: toInputDate(initialData.appliedDate) || toInputDate(new Date()),
        recruiterName: initialData.recruiterName || '',
        recruiterEmail: initialData.recruiterEmail || '',
        notes: initialData.notes || '',
        statusNote: '',
        followUpDate: toInputDate(initialData.followUpDate),
        suggestedIntervalDays: '',
      });
    } else {
      setForm({
        companyName: '',
        jobRole: '',
        location: 'Remote',
        workMode: 'Hybrid',
        jobType: 'Full-time',
        salaryRange: '',
        jobUrl: '',
        source: 'Company Portal',
        priority: 'Medium',
        status: 'Application Submitted',
        appliedDate: toInputDate(new Date()),
        recruiterName: '',
        recruiterEmail: '',
        notes: '',
        statusNote: '',
        followUpDate: '',
        suggestedIntervalDays: '',
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  const defaultDays = user?.defaultFollowUpDays || 6;
  const statusChanged = isEditing && form.status !== initialData?.status;

  const applySuggestion = (days) => {
    const computed = addDaysToInputDate(form.appliedDate || new Date(), days);
    setForm((prev) => ({
      ...prev,
      followUpDate: computed,
      suggestedIntervalDays: days,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        followUpDate: form.followUpDate || null,
        suggestedIntervalDays: form.suggestedIntervalDays
          ? Number(form.suggestedIntervalDays)
          : null,
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {isEditing ? 'Edit Application' : 'Add New Application'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track opportunity details, stage transitions, and optional follow-up reminders.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="e.g., Frigga Cloud Labs"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job Role *
              </label>
              <input
                type="text"
                required
                value={form.jobRole}
                onChange={(e) => setForm({ ...form, jobRole: e.target.value })}
                placeholder="e.g., MERN Stack Developer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stage / Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {APPLICATION_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Applied Date
              </label>
              <input
                type="date"
                value={form.appliedDate}
                onChange={(e) => setForm({ ...form, appliedDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {(statusChanged || !isEditing) && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Timeline Event Note (optional)
                </label>
                <input
                  type="text"
                  value={form.statusNote}
                  onChange={(e) => setForm({ ...form, statusNote: e.target.value })}
                  placeholder={
                    statusChanged
                      ? `Add a note for moving to "${form.status}"...`
                      : 'Note for initial submission...'
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Work Mode
                </label>
                <select
                  value={form.workMode}
                  onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option>Remote</option>
                  <option>Hybrid</option>
                  <option>On-site</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job Type
              </label>
              <select
                value={form.jobType}
                onChange={(e) => setForm({ ...form, jobType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option>Full-time</option>
                <option>Internship</option>
                <option>Contract</option>
                <option>Part-time</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Salary / Compensation
              </label>
              <input
                type="text"
                value={form.salaryRange}
                onChange={(e) => setForm({ ...form, salaryRange: e.target.value })}
                placeholder="e.g., 12–16 LPA or $110k"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recruiter Name
              </label>
              <input
                type="text"
                value={form.recruiterName}
                onChange={(e) => setForm({ ...form, recruiterName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recruiter Email
              </label>
              <input
                type="email"
                value={form.recruiterEmail}
                onChange={(e) => setForm({ ...form, recruiterEmail: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job Posting URL
              </label>
              <input
                type="url"
                value={form.jobUrl}
                onChange={(e) => setForm({ ...form, jobUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Smart Follow-up Date (Editable Suggestion)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FOLLOWUP_SUGGESTIONS.map((s) => (
                  <button
                    key={s.days}
                    type="button"
                    onClick={() => applySuggestion(s.days)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      Number(form.suggestedIntervalDays) === s.days
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-indigo-50'
                    }`}
                  >
                    +{s.days}d{s.days === defaultDays ? ' (Default)' : ''}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="date"
              value={form.followUpDate}
              onChange={(e) =>
                setForm({
                  ...form,
                  followUpDate: e.target.value,
                  suggestedIntervalDays: '',
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Application Notes
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Key requirements, referral details, or role notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
