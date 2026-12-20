import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Mail,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { APPLICATION_STAGES, FOLLOWUP_SUGGESTIONS } from '../constants/stages';
import { applicationsAPI, followUpsAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FollowUpBadge from '../components/FollowUpBadge';
import ApplicationTimeline from '../components/ApplicationTimeline';
import ActivityFeed from '../components/ActivityFeed';
import ApplicationModal from '../components/ApplicationModal';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { addDaysToInputDate, formatDate, formatDateTime } from '../utils/formatters';

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStage, setUpdatingStage] = useState(false);

  const [followUpDate, setFollowUpDate] = useState('');
  const [recruiterNote, setRecruiterNote] = useState('');
  const [suggestedDays, setSuggestedDays] = useState(null);
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await applicationsAPI.getById(id);
      setDetails(res);
      setNewStatus(res.application.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleStageUpdate = async (e) => {
    e.preventDefault();
    if (!newStatus || newStatus === details.application.status) return;
    setUpdatingStage(true);
    try {
      await applicationsAPI.update(id, { status: newStatus, statusNote });
      setStatusNote('');
      await loadDetails();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleSaveTimelineNote = async (entryId, note) => {
    await applicationsAPI.updateTimelineNote(id, entryId, note);
    await loadDetails();
  };

  const handleEditApplication = async (payload) => {
    await applicationsAPI.update(id, payload);
    await loadDetails();
  };

  const handleDeleteApplication = async () => {
    if (
      !window.confirm(
        `Delete ${details.application.companyName} — ${details.application.jobRole}?`
      )
    ) {
      return;
    }
    await applicationsAPI.remove(id);
    navigate('/applications');
  };

  const handleAddFollowUp = async (e) => {
    e.preventDefault();
    if (!followUpDate) return;
    setSavingFollowUp(true);
    try {
      await followUpsAPI.create({
        applicationId: id,
        dueDate: followUpDate,
        suggestedIntervalDays: suggestedDays,
        recruiterNote,
      });
      setFollowUpDate('');
      setRecruiterNote('');
      setSuggestedDays(null);
      await loadDetails();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingFollowUp(false);
    }
  };

  const handleCompleteFollowUp = async (followUpId) => {
    await followUpsAPI.update(followUpId, { status: 'Completed' });
    await loadDetails();
  };

  if (loading) return <LoadingState message="Loading application journey..." />;
  if (error && !details) return <ErrorState message={error} onRetry={loadDetails} />;
  if (!details) return null;

  const { application, interviews = [], followUps = [], preparations = [], activities = [] } =
    details;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Applications
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="w-4 h-4" />
            Edit Details
          </button>
          <button
            onClick={handleDeleteApplication}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-sm font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadDetails} />}

      {/* Header Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">
                {application.companyName}
              </h1>
              <StatusBadge status={application.status} />
              {application.followUpDate && (
                <FollowUpBadge indicator={application.followUpStatus} />
              )}
            </div>
            <p className="text-base font-medium text-slate-700 mt-1">
              {application.jobRole}
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {application.location || 'Remote'} ({application.workMode})
              </span>
              <span>Applied {formatDate(application.appliedDate)}</span>
              {application.salaryRange && <span>Comp: {application.salaryRange}</span>}
              {application.recruiterName && (
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  {application.recruiterName}
                </span>
              )}
              {application.recruiterEmail && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" />
                  {application.recruiterEmail}
                </span>
              )}
              {application.jobUrl && (
                <a
                  href={application.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium"
                >
                  Job Posting <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
            {application.notes && (
              <p className="mt-4 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                {application.notes}
              </p>
            )}
          </div>

          {/* Quick Stage Transition Form */}
          <form
            onSubmit={handleStageUpdate}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 w-full lg:w-80 space-y-2.5 shrink-0"
          >
            <label className="block text-xs font-semibold text-slate-700">
              Update Journey Stage
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {APPLICATION_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional note for this stage..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <button
              type="submit"
              disabled={updatingStage || newStatus === application.status}
              className="w-full py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {updatingStage
                ? 'Updating...'
                : newStatus === application.status
                  ? 'Select a new stage to record'
                  : 'Record Stage Change'}
            </button>
          </form>
        </div>
      </div>

      {/* Main Content Grid: Timeline + Follow-ups/Interviews/Prep */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Application Journey Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-1">
              Application Journey Timeline
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Chronological progression across stages with timestamps and editable event notes.
            </p>
            <ApplicationTimeline
              currentStatus={application.status}
              statusHistory={application.statusHistory || []}
              onSaveNote={handleSaveTimelineNote}
            />
          </div>

          {/* Complete Chronological Activity History */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-1">
              Complete Activity History
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Chronological audit trail of every action taken on this application.
            </p>
            <ActivityFeed activities={activities} showApplicationLink={false} />
          </div>
        </div>

        {/* Right Sidebar: Follow-ups, Interviews, Prep Notes */}
        <div className="space-y-6">
          {/* Follow-up Assistant */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Smart Follow-up Assistant
              </h2>
            </div>

            <form onSubmit={handleAddFollowUp} className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {FOLLOWUP_SUGGESTIONS.map((s) => (
                  <button
                    key={s.days}
                    type="button"
                    onClick={() => {
                      setFollowUpDate(
                        addDaysToInputDate(application.appliedDate || new Date(), s.days)
                      );
                      setSuggestedDays(s.days);
                    }}
                    className={`px-2 py-1 rounded-md text-xs font-medium border ${
                      suggestedDays === s.days
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    +{s.days}d
                  </button>
                ))}
              </div>
              <input
                type="date"
                required
                value={followUpDate}
                onChange={(e) => {
                  setFollowUpDate(e.target.value);
                  setSuggestedDays(null);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={recruiterNote}
                onChange={(e) => setRecruiterNote(e.target.value)}
                placeholder="Recruiter communication notes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={savingFollowUp}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {savingFollowUp ? 'Scheduling...' : 'Schedule Follow-up'}
              </button>
            </form>

            {followUps.length > 0 && (
              <ul className="divide-y divide-slate-100 pt-2 border-t border-slate-100">
                {followUps.map((f) => (
                  <li key={f._id} className="py-2.5 flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-800">
                          {formatDate(f.dueDate)}
                        </span>
                        <FollowUpBadge indicator={f.indicator} />
                      </div>
                      {f.recruiterNote && (
                        <p className="text-xs text-slate-600 mt-1">{f.recruiterNote}</p>
                      )}
                    </div>
                    {f.status !== 'Completed' && (
                      <button
                        onClick={() => handleCompleteFollowUp(f._id)}
                        title="Mark completed"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Linked Interviews */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-violet-600" />
                <h2 className="text-base font-semibold text-slate-900">Interviews</h2>
              </div>
              <Link to="/interviews" className="text-xs font-medium text-indigo-600 hover:underline">
                Manage
              </Link>
            </div>
            {interviews.length ? (
              <ul className="space-y-3">
                {interviews.map((iv) => (
                  <li
                    key={iv._id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>
                        {iv.interviewType} • {iv.interviewRound}
                      </span>
                    </div>
                    <p className="text-slate-600">{formatDateTime(iv.interviewDate)}</p>
                    {iv.feedback && (
                      <p className="text-slate-500 pt-1 border-t border-slate-200">
                        Feedback: {iv.feedback}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No interviews scheduled for this role.</p>
            )}
          </div>

          {/* Linked Preparation Notes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Preparation Notes
                </h2>
              </div>
              <Link
                to="/preparation"
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                Open Hub
              </Link>
            </div>
            {preparations.length ? (
              <ul className="space-y-2.5">
                {preparations.map((prep) => (
                  <li
                    key={prep._id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium mb-1">
                      {prep.category}
                    </span>
                    <p className="font-semibold text-slate-800">{prep.question}</p>
                    {prep.answer && (
                      <p className="text-slate-600 mt-1 line-clamp-2">{prep.answer}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                No preparation notes linked to this application yet.
              </p>
            )}
          </div>
        </div>
      </div>

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleEditApplication}
        initialData={application}
      />
    </div>
  );
}
