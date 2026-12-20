import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  MessageSquarePlus,
  Save,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { MAIN_JOURNEY_PATH } from '../constants/stages';
import { formatDateTime } from '../utils/formatters';

export default function ApplicationTimeline({
  currentStatus,
  statusHistory = [],
  onSaveNote,
}) {
  const [editingId, setEditingId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const reachedStatuses = new Set(statusHistory.map((h) => h.status));
  const isTerminalExit = currentStatus === 'Rejected' || currentStatus === 'Withdrawn';

  // Upcoming stages from the standard progression that have not yet occurred
  const currentMainIndex = MAIN_JOURNEY_PATH.indexOf(currentStatus);
  const upcomingStages = isTerminalExit
    ? []
    : MAIN_JOURNEY_PATH.filter((stage, idx) => {
        if (reachedStatuses.has(stage) || stage === currentStatus) return false;
        return currentMainIndex === -1 ? true : idx > currentMainIndex;
      });

  const handleEditClick = (entry) => {
    setEditingId(entry._id);
    setNoteDraft(entry.note || '');
  };

  const handleSave = async (entryId) => {
    setSaving(true);
    try {
      await onSaveNote(entryId, noteDraft);
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
          Recorded Journey History
        </h3>
        <ol className="relative border-l-2 border-slate-200 ml-3 space-y-6">
          {statusHistory.map((entry, idx) => {
            const isCurrent =
              idx === statusHistory.length - 1 && entry.status === currentStatus;
            const isNegative =
              entry.status === 'Rejected' || entry.status === 'Withdrawn';

            let nodeIcon = <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
            let ringClasses = 'bg-emerald-50 border-emerald-300';

            if (isCurrent && isNegative) {
              nodeIcon = <XCircle className="w-4 h-4 text-rose-600" />;
              ringClasses = 'bg-rose-50 border-rose-400 ring-4 ring-rose-100';
            } else if (isCurrent) {
              nodeIcon = <Sparkles className="w-4 h-4 text-indigo-600" />;
              ringClasses = 'bg-indigo-50 border-indigo-500 ring-4 ring-indigo-100';
            }

            return (
              <li key={entry._id || `${entry.status}-${idx}`} className="ml-6">
                <span
                  className={`absolute -left-[13px] flex items-center justify-center w-6 h-6 rounded-full border-2 ${ringClasses}`}
                >
                  {nodeIcon}
                </span>

                <div
                  className={`rounded-xl border p-4 transition-colors ${
                    isCurrent
                      ? isNegative
                        ? 'border-rose-200 bg-rose-50/40'
                        : 'border-indigo-200 bg-indigo-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {entry.status}
                      </span>
                      {isCurrent ? (
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isNegative
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-indigo-100 text-indigo-700'
                          }`}
                        >
                          Current Stage
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          Completed
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDateTime(entry.changedAt)}
                    </span>
                  </div>

                  {editingId === entry._id ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add context, assessment score, or interviewer highlights..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSave(entry._id)}
                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {saving ? 'Saving...' : 'Save Note'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex items-start justify-between gap-3">
                      <p className="text-sm text-slate-600">
                        {entry.note ? (
                          entry.note
                        ) : (
                          <span className="italic text-slate-400">
                            No note recorded for this stage yet.
                          </span>
                        )}
                      </p>
                      {entry._id && onSaveNote && (
                        <button
                          type="button"
                          onClick={() => handleEditClick(entry)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 shrink-0"
                        >
                          {entry.note ? (
                            <>
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </>
                          ) : (
                            <>
                              <MessageSquarePlus className="w-3.5 h-3.5" /> Add Note
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {upcomingStages.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Upcoming Stages
          </h3>
          <ol className="relative border-l-2 border-dashed border-slate-200 ml-3 space-y-3">
            {upcomingStages.map((stage) => (
              <li key={stage} className="ml-6 flex items-center gap-2 py-1.5">
                <span className="absolute -left-[11px] flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 border border-slate-300">
                  <Circle className="w-2.5 h-2.5 text-slate-400" />
                </span>
                <span className="text-sm font-medium text-slate-400">{stage}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                  Upcoming
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
