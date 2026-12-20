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

export const TERMINAL_STAGES = ['Selected', 'Rejected', 'Withdrawn'];

export const ACTIVE_STAGES = APPLICATION_STAGES.filter(
  (stage) => !TERMINAL_STAGES.includes(stage)
);

export const INTERVIEW_REACHED_STAGES = [
  'Interview Scheduled',
  'Interview Completed',
  'Offer Received',
  'Selected',
];

export const OFFER_REACHED_STAGES = ['Offer Received', 'Selected'];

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

export const ACTIVITY_TYPES = [
  'APPLICATION_CREATED',
  'APPLICATION_UPDATED',
  'STATUS_CHANGED',
  'INTERVIEW_SCHEDULED',
  'INTERVIEW_UPDATED',
  'FOLLOWUP_ADDED',
  'FOLLOWUP_COMPLETED',
  'NOTES_UPDATED',
  'PREPARATION_ADDED',
];

export const FOLLOWUP_SUGGESTIONS = [
  { label: '5 days after applying', days: 5 },
  { label: '6 days after applying', days: 6 },
  { label: '7 days after applying', days: 7 },
];
