import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { FOLLOWUP_SUGGESTIONS } from '../constants/stages';
import { applicationsAPI, followUpsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import FollowUpBadge from '../components/FollowUpBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { addDaysToInputDate, formatDate, toInputDate } from '../utils/formatters';

export default function FollowUpsPage() {
  const { user } = useAuth();
  const [followUps, setFollowUps] = useState([]);
  const [summary, setSummary] = useState({
    upcoming: 0,
    dueToday: 0,
    overdue: 0,
    completed: 0,
  });
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    applicationId: '',
    dueDate: '',
    suggestedIntervalDays: '',
    recruiterNote: '',
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [fuRes, appRes] = await Promise.all([
        followUpsAPI.list({ indicator: filter }),
        applicationsAPI.list(),
      ]);
      setFollowUps(fuRes.followUps || []);
      setSummary(fuRes.summary || { upcoming: 0, dueToday: 0, overdue: 0, completed: 0 });
      setApplications(appRes.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    const firstApp = applications[0];
    const defaultDays = user?.defaultFollowUpDays || 6;
    setEditing(null);
    setForm({
      applicationId: firstApp?._id || '',
      dueDate: addDaysToInputDate(firstApp?.appliedDate || new Date(), defaultDays),
      suggestedIntervalDays: defaultDays,
      recruiterNote: '',
    });
    setModalOpen(true);
  };

  const openEdit = (fu) => {
    setEditing(fu);
    setForm({
      applicationId: fu.applicationId?._id || fu.applicationId || '',
      dueDate: toInputDate(fu.dueDate),
      suggestedIntervalDays: fu.suggestedIntervalDays || '',
      recruiterNote: fu.recruiterNote || '',
    });
    setModalOpen(true);
  };

  const handleApplySuggestion = (days) => {
    const selectedApp = applications.find((a) => a._id === form.applicationId);
    const base = selectedApp?.appliedDate || new Date();
    setForm((prev) => ({
      ...prev,
      dueDate: addDaysToInputDate(base, days),
      suggestedIntervalDays: days,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        suggestedIntervalDays: form.suggestedIntervalDays
          ? Number(form.suggestedIntervalDays)
          : null,
      };
      if (editing) {
        await followUpsAPI.update(editing._id, payload);
      } else {
        await followUpsAPI.create(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (fu) => {
    const nextStatus = fu.status === 'Completed' ? 'Pending' : 'Completed';
    await followUpsAPI.update(fu._id, { status: nextStatus });
    await loadData();
  };

  const handleDelete = async (fu) => {
    if (!window.confirm('Remove this follow-up reminder?')) return;
    await followUpsAPI.remove(fu._id);
    await loadData();
  };

  const overdueItems = followUps.filter((f) => f.indicator === 'Overdue');
  const activeItems = followUps.filter((f) => f.indicator !== 'Overdue');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Smart Follow-up Assistant</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track recruiter outreach with editable 5–7 day follow-up suggestions (no automatic emails sent).
          </p>
        </div>
        <button
          onClick={openCreate}
          disabled={!applications.length}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Follow-up
        </button>
      </div>

      {/* Indicator Summary Filter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          {
            key: 'All',
            label: 'All',
            count: summary.upcoming + summary.dueToday + summary.overdue + summary.completed,
          },
          { key: 'Overdue', label: 'Overdue', count: summary.overdue },
          { key: 'Due Today', label: 'Due Today', count: summary.dueToday },
          { key: 'Upcoming', label: 'Upcoming', count: summary.upcoming },
          { key: 'Completed', label: 'Completed', count: summary.completed },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`p-3.5 rounded-xl border text-left transition-colors ${
              filter === tab.key
                ? 'border-indigo-600 bg-indigo-50/70'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <p className="text-xs font-medium text-slate-500">{tab.label}</p>
            <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{tab.count}</p>
          </button>
        ))}
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingState message="Loading follow-ups..." />
      ) : followUps.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No follow-ups in this view"
          description="Schedule a follow-up reminder 5–7 days after applying so you never miss a recruiter check-in."
          action={
            applications.length > 0 && (
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" />
                Schedule Follow-up
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {overdueItems.length > 0 && (
            <div className="bg-white rounded-xl border border-rose-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-rose-50 border-b border-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h2 className="text-sm font-semibold text-rose-900">
                  Overdue Follow-ups ({overdueItems.length})
                </h2>
              </div>
              <FollowUpList
                items={overdueItems}
                onToggleComplete={handleToggleComplete}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            </div>
          )}

          {activeItems.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-800">
                  Scheduled & Completed Follow-ups ({activeItems.length})
                </h2>
              </div>
              <FollowUpList
                items={activeItems}
                onToggleComplete={handleToggleComplete}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editing ? 'Edit Follow-up' : 'Schedule Follow-up'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Application *
                </label>
                <select
                  required
                  disabled={Boolean(editing)}
                  value={form.applicationId}
                  onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
                >
                  {applications.map((app) => (
                    <option key={app._id} value={app._id}>
                      {app.companyName} — {app.jobRole} (Applied {formatDate(app.appliedDate)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Suggested Intervals (Editable)
                  </span>
                  <div className="flex gap-1.5">
                    {FOLLOWUP_SUGGESTIONS.map((s) => (
                      <button
                        key={s.days}
                        type="button"
                        onClick={() => handleApplySuggestion(s.days)}
                        className={`px-2 py-1 rounded-md text-xs font-medium border ${
                          Number(form.suggestedIntervalDays) === s.days
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-indigo-50'
                        }`}
                      >
                        +{s.days}d
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="date"
                  required
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm({ ...form, dueDate: e.target.value, suggestedIntervalDays: '' })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recruiter Communication Notes
                </label>
                <textarea
                  rows={3}
                  value={form.recruiterNote}
                  onChange={(e) => setForm({ ...form, recruiterNote: e.target.value })}
                  placeholder="Message sent via LinkedIn/email, recruiter response, next check-in topic..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function FollowUpList({ items, onToggleComplete, onEdit, onDelete }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((fu) => (
        <li
          key={fu._id}
          className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/applications/${fu.applicationId?._id}`}
                className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
              >
                {fu.applicationId?.companyName} — {fu.applicationId?.jobRole}
              </Link>
              <FollowUpBadge indicator={fu.indicator} />
            </div>
            <p className="text-xs text-slate-500">
              Follow-up Date: <strong className="text-slate-700">{formatDate(fu.dueDate)}</strong>
              {fu.applicationId?.recruiterName && (
                <> • Recruiter: {fu.applicationId.recruiterName}</>
              )}
              {fu.suggestedIntervalDays && <> • +{fu.suggestedIntervalDays}d suggestion</>}
            </p>
            {fu.recruiterNote && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 inline-block mt-1">
                {fu.recruiterNote}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onToggleComplete(fu)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                fu.status === 'Completed'
                  ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {fu.status === 'Completed' ? 'Reopen' : 'Mark Completed'}
            </button>
            <button
              onClick={() => onEdit(fu)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
              title="Edit"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(fu)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
