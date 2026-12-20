import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  BellPlus,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  FileEdit,
  FileText,
  PlusCircle,
} from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const ACTIVITY_META = {
  APPLICATION_CREATED: {
    icon: PlusCircle,
    badge: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    label: 'Created',
  },
  APPLICATION_UPDATED: {
    icon: FileEdit,
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Updated',
  },
  STATUS_CHANGED: {
    icon: ArrowRightLeft,
    badge: 'bg-violet-50 text-violet-600 border-violet-200',
    label: 'Status',
  },
  INTERVIEW_SCHEDULED: {
    icon: CalendarPlus,
    badge: 'bg-sky-50 text-sky-600 border-sky-200',
    label: 'Interview',
  },
  INTERVIEW_UPDATED: {
    icon: CalendarPlus,
    badge: 'bg-cyan-50 text-cyan-600 border-cyan-200',
    label: 'Interview',
  },
  FOLLOWUP_ADDED: {
    icon: BellPlus,
    badge: 'bg-amber-50 text-amber-600 border-amber-200',
    label: 'Follow-up',
  },
  FOLLOWUP_COMPLETED: {
    icon: CheckCircle2,
    badge: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    label: 'Completed',
  },
  NOTES_UPDATED: {
    icon: FileText,
    badge: 'bg-teal-50 text-teal-600 border-teal-200',
    label: 'Notes',
  },
  PREPARATION_ADDED: {
    icon: BookOpen,
    badge: 'bg-purple-50 text-purple-600 border-purple-200',
    label: 'Prep',
  },
};

export default function ActivityFeed({ activities = [], showApplicationLink = true }) {
  if (!activities.length) {
    return (
      <p className="text-sm text-slate-500 py-6 text-center">
        No activity recorded yet.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-slate-100">
      {activities.map((act) => {
        const meta = ACTIVITY_META[act.activityType] || ACTIVITY_META.APPLICATION_UPDATED;
        const Icon = meta.icon;
        const appRef = act.applicationId;
        const appId = typeof appRef === 'object' ? appRef?._id : appRef;

        return (
          <li key={act._id} className="py-3 flex items-start gap-3">
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${meta.badge}`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-800 leading-snug">{act.description}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                <span>{formatDateTime(act.timestamp)}</span>
                {showApplicationLink && appId && typeof appRef === 'object' && (
                  <>
                    <span>•</span>
                    <Link
                      to={`/applications/${appId}`}
                      className="text-indigo-600 hover:underline font-medium"
                    >
                      {appRef.companyName} — {appRef.jobRole}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
