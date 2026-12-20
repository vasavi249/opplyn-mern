export const APPLICATION_STAGES = [
  'Application Submitted',
  'Assessment Received',
  'Assessment Completed',
  'Interview Scheduled',
  'Interview Completed',
  'Offer Received',
  'Selected',
  'Rejected',
  'Withdrawn',
];

export const MAIN_JOURNEY_PATH = [
  'Application Submitted',
  'Assessment Received',
  'Assessment Completed',
  'Interview Scheduled',
  'Interview Completed',
  'Offer Received',
  'Selected',
];

export const TERMINAL_STAGES = ['Selected', 'Rejected', 'Withdrawn'];

export const INTERVIEW_TYPES = [
  'Technical',
  'HR',
  'Coding',
  'System Design',
  'Managerial',
  'Behavioral',
  'Final',
];

export const PREPARATION_CATEGORIES = [
  'Technical Round',
  'HR Round',
  'Coding Round',
  'Managerial Round',
  'General Preparation',
];

export const FOLLOWUP_SUGGESTIONS = [
  { label: '5 days after applying', days: 5 },
  { label: '6 days after applying', days: 6 },
  { label: '7 days after applying', days: 7 },
];

export const STAGE_COLORS = {
  'Application Submitted': 'bg-slate-100 text-slate-700 border-slate-200',
  'Assessment Received': 'bg-sky-50 text-sky-700 border-sky-200',
  'Assessment Completed': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'Interview Scheduled': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Interview Completed': 'bg-violet-50 text-violet-700 border-violet-200',
  'Offer Received': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Selected: 'bg-green-100 text-green-800 border-green-300',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Withdrawn: 'bg-amber-50 text-amber-700 border-amber-200',
};

export const FOLLOWUP_INDICATOR_STYLES = {
  Upcoming: 'bg-sky-50 text-sky-700 border-sky-200',
  'Due Today': 'bg-amber-50 text-amber-700 border-amber-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  None: 'bg-slate-100 text-slate-500 border-slate-200',
};
