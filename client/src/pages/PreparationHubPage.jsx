import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { PREPARATION_CATEGORIES } from '../constants/stages';
import { applicationsAPI, preparationAPI } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { formatDate, toInputDate } from '../utils/formatters';

export default function PreparationHubPage() {
  const [preparations, setPreparations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [appFilter, setAppFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    applicationId: '',
    category: 'Technical Round',
    interviewRound: '',
    interviewDate: '',
    question: '',
    answer: '',
    notes: '',
    experience: '',
    feedback: '',
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prepRes, appRes] = await Promise.all([
        preparationAPI.list({
          category: categoryFilter,
          applicationId: appFilter || undefined,
          search: search || undefined,
        }),
        applicationsAPI.list(),
      ]);
      setPreparations(prepRes.preparations || []);
      setApplications(appRes.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, appFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Organize preparation materials by company and job role
  const groupedByOpportunity = useMemo(() => {
    const groups = new Map();
    for (const item of preparations) {
      const app = item.applicationId;
      const key = app?._id || 'unlinked';
      if (!groups.has(key)) {
        groups.set(key, {
          applicationId: app?._id,
          companyName: app?.companyName || 'General',
          jobRole: app?.jobRole || 'Preparation',
          items: [],
        });
      }
      groups.get(key).items.push(item);
    }
    return Array.from(groups.values());
  }, [preparations]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      applicationId: appFilter || applications[0]?._id || '',
      category: categoryFilter !== 'All' ? categoryFilter : 'Technical Round',
      interviewRound: '',
      interviewDate: '',
      question: '',
      answer: '',
      notes: '',
      experience: '',
      feedback: '',
    });
    setModalOpen(true);
  };

  const openEdit = (prep) => {
    setEditing(prep);
    setForm({
      applicationId: prep.applicationId?._id || prep.applicationId || '',
      category: prep.category || 'Technical Round',
      interviewRound: prep.interviewRound || '',
      interviewDate: toInputDate(prep.interviewDate),
      question: prep.question || '',
      answer: prep.answer || '',
      notes: prep.notes || '',
      experience: prep.experience || '',
      feedback: prep.feedback || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        interviewDate: form.interviewDate || null,
      };
      if (editing) {
        await preparationAPI.update(editing._id, payload);
      } else {
        await preparationAPI.create(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (prep) => {
    if (!window.confirm('Delete this preparation note?')) return;
    try {
      await preparationAPI.remove(prep._id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Preparation Hub</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organize technical/HR questions, personal answers, interview experiences, and feedback by company & role.
          </p>
        </div>
        <button
          onClick={openCreate}
          disabled={!applications.length}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Prep Note
        </button>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        {['All', ...PREPARATION_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              categoryFilter === cat
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search & Application Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions, answers, feedback..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <select
          value={appFilter}
          onChange={(e) => setAppFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Companies & Roles</option>
          {applications.map((app) => (
            <option key={app._id} value={app._id}>
              {app.companyName} — {app.jobRole}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingState message="Loading preparation workspace..." />
      ) : groupedByOpportunity.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No preparation notes yet"
          description={
            applications.length
              ? 'Save technical questions, HR answers, and round feedback linked to your applications.'
              : 'Create a job application first to start organizing interview prep.'
          }
          action={
            applications.length > 0 && (
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" />
                Create Preparation Note
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {groupedByOpportunity.map((group) => (
            <section
              key={group.applicationId || group.companyName}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  {group.applicationId ? (
                    <Link
                      to={`/applications/${group.applicationId}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {group.companyName} — {group.jobRole}
                    </Link>
                  ) : (
                    <h2 className="text-base font-semibold text-slate-900">
                      {group.companyName} — {group.jobRole}
                    </h2>
                  )}
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {group.items.length} {group.items.length === 1 ? 'note' : 'notes'}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((prep) => (
                  <div key={prep._id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {prep.category}
                        </span>
                        {prep.interviewRound && (
                          <span className="px-2 py-0.5 rounded-md text-xs bg-slate-100 text-slate-700">
                            {prep.interviewRound}
                          </span>
                        )}
                        {prep.interviewDate && (
                          <span className="text-xs text-slate-500">
                            {formatDate(prep.interviewDate)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(prep)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                          title="Edit note"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(prep)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          title="Delete note"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-900">{prep.question}</p>
                    </div>

                    {prep.answer && (
                      <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm text-slate-700 whitespace-pre-line">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                          Personal Answer / Prep Points
                        </span>
                        {prep.answer}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      {prep.notes && (
                        <div className="p-2.5 rounded-lg bg-amber-50/50 border border-amber-100 text-slate-700">
                          <strong className="block text-amber-900 mb-0.5">Prep Notes</strong>
                          {prep.notes}
                        </div>
                      )}
                      {prep.experience && (
                        <div className="p-2.5 rounded-lg bg-sky-50/50 border border-sky-100 text-slate-700">
                          <strong className="block text-sky-900 mb-0.5">
                            Interview Experience
                          </strong>
                          {prep.experience}
                        </div>
                      )}
                      {prep.feedback && (
                        <div className="p-2.5 rounded-lg bg-emerald-50/50 border border-emerald-100 text-slate-700">
                          <strong className="block text-emerald-900 mb-0.5">
                            Interviewer Feedback
                          </strong>
                          {prep.feedback}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editing ? 'Edit Preparation Note' : 'New Preparation Note'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Linked Application *
                  </label>
                  <select
                    required
                    value={form.applicationId}
                    onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {applications.map((app) => (
                      <option key={app._id} value={app._id}>
                        {app.companyName} — {app.jobRole}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {PREPARATION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Interview Round
                  </label>
                  <input
                    type="text"
                    value={form.interviewRound}
                    onChange={(e) => setForm({ ...form, interviewRound: e.target.value })}
                    placeholder="e.g., Round 2 - System Design"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Interview Date
                  </label>
                  <input
                    type="date"
                    value={form.interviewDate}
                    onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Interview Question / Topic *
                </label>
                <input
                  type="text"
                  required
                  value={form.question}
                  onChange={(e) => setForm({ ...form, question: e.target.value })}
                  placeholder="e.g., How do you design idempotent REST APIs in Express & MongoDB?"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Personal Answer / Preparation Points
                </label>
                <textarea
                  rows={3}
                  value={form.answer}
                  onChange={(e) => setForm({ ...form, answer: e.target.value })}
                  placeholder="Outline your STAR story, code approach, or architecture points..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Additional Notes
                  </label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Interview Experience
                  </label>
                  <textarea
                    rows={2}
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Interviewer Feedback
                </label>
                <textarea
                  rows={2}
                  value={form.feedback}
                  onChange={(e) => setForm({ ...form, feedback: e.target.value })}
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
                  className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
