import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  Edit3,
  ExternalLink,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { INTERVIEW_TYPES } from '../constants/stages';
import { applicationsAPI, interviewsAPI } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, toInputDateTimeLocal } from '../utils/formatters';

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    applicationId: '',
    interviewDate: '',
    interviewType: 'Technical',
    interviewRound: 'Round 1',
    meetingLink: '',
    preparationNotes: '',
    feedback: '',
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ivRes, appRes] = await Promise.all([
        interviewsAPI.list({ interviewType: typeFilter }),
        applicationsAPI.list(),
      ]);
      setInterviews(ivRes.interviews || []);
      setApplications(appRes.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      applicationId: applications[0]?._id || '',
      interviewDate: '',
      interviewType: 'Technical',
      interviewRound: 'Round 1',
      meetingLink: '',
      preparationNotes: '',
      feedback: '',
    });
    setModalOpen(true);
  };

  const openEdit = (iv) => {
    setEditing(iv);
    setForm({
      applicationId: iv.applicationId?._id || iv.applicationId || '',
      interviewDate: toInputDateTimeLocal(iv.interviewDate),
      interviewType: iv.interviewType || 'Technical',
      interviewRound: iv.interviewRound || 'Round 1',
      meetingLink: iv.meetingLink || '',
      preparationNotes: iv.preparationNotes || '',
      feedback: iv.feedback || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await interviewsAPI.update(editing._id, form);
      } else {
        await interviewsAPI.create(form);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (iv) => {
    if (!window.confirm(`Delete ${iv.interviewType} interview with ${iv.companyName}?`)) {
      return;
    }
    try {
      await interviewsAPI.remove(iv._id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const now = new Date();
  const upcoming = interviews.filter((i) => new Date(i.interviewDate) >= now);
  const past = interviews.filter((i) => new Date(i.interviewDate) < now);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Interview Tracker</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Schedule rounds, store meeting links, and record interviewer feedback.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="All">All Types</option>
            {INTERVIEW_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <button
            onClick={openCreate}
            disabled={!applications.length}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Schedule Interview
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingState message="Loading interviews..." />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled yet"
          description={
            applications.length
              ? 'Schedule an interview round for any of your active applications.'
              : 'Create an application first before scheduling an interview.'
          }
          action={
            applications.length ? (
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" />
                Schedule Interview
              </button>
            ) : (
              <Link
                to="/applications"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                Go to My Applications
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {[
            { title: 'Upcoming Interviews', items: upcoming },
            { title: 'Past Interviews', items: past },
          ].map(
            (section) =>
              section.items.length > 0 && (
                <div key={section.title} className="space-y-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                    {section.title} ({section.items.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {section.items.map((iv) => (
                      <div
                        key={iv._id}
                        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <Link
                                to={`/applications/${iv.applicationId?._id || iv.applicationId}`}
                                className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                              >
                                {iv.companyName}
                              </Link>
                              <p className="text-sm text-slate-600">{iv.jobRole}</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {iv.interviewType} • {iv.interviewRound}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {formatDateTime(iv.interviewDate)}
                            </span>
                            {iv.applicationId?.status && (
                              <StatusBadge status={iv.applicationId.status} />
                            )}
                          </div>

                          {iv.preparationNotes && (
                            <p className="mt-3 text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                              <strong className="text-slate-700">Prep Notes: </strong>
                              {iv.preparationNotes}
                            </p>
                          )}

                          {iv.feedback && (
                            <p className="mt-2 text-xs text-slate-600 bg-emerald-50/50 rounded-lg p-2.5 border border-emerald-100">
                              <strong className="text-emerald-800">Feedback: </strong>
                              {iv.feedback}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          {iv.meetingLink ? (
                            <a
                              href={iv.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Join Meeting
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">No meeting link</span>
                          )}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEdit(iv)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                              title="Edit interview"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(iv)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                              title="Delete interview"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editing ? 'Edit Interview' : 'Schedule Interview'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Linked Application *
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
                      {app.companyName} — {app.jobRole}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.interviewDate}
                    onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Interview Type
                  </label>
                  <select
                    value={form.interviewType}
                    onChange={(e) => setForm({ ...form, interviewType: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {INTERVIEW_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Interview Round
                  </label>
                  <input
                    type="text"
                    value={form.interviewRound}
                    onChange={(e) => setForm({ ...form, interviewRound: e.target.value })}
                    placeholder="e.g., Round 1 / Technical Panel"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Meeting Link
                  </label>
                  <input
                    type="url"
                    value={form.meetingLink}
                    onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
                    placeholder="https://meet.google.com/..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preparation Notes
                </label>
                <textarea
                  rows={3}
                  value={form.preparationNotes}
                  onChange={(e) => setForm({ ...form, preparationNotes: e.target.value })}
                  placeholder="Topics to revise, system design focus, questions to ask..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Interviewer Feedback / Post-Interview Reflection
                </label>
                <textarea
                  rows={2}
                  value={form.feedback}
                  onChange={(e) => setForm({ ...form, feedback: e.target.value })}
                  placeholder="Feedback received or takeaways..."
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
                  {saving ? 'Saving...' : editing ? 'Update Interview' : 'Schedule Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
