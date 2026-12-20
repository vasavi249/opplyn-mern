import Application from '../models/Application.js';
import FollowUp from '../models/FollowUp.js';

/**
 * Return a YYYY-MM-DD key in UTC for stored date-only inputs, or local date for "now".
 */
export function toUtcDateKey(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function getTodayDateKey(referenceDate = new Date()) {
  const d = new Date(referenceDate);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Compute visual follow-up indicator:
 * - Completed
 * - Overdue
 * - Due Today
 * - Upcoming
 * - None
 */
export function computeFollowUpIndicator(followUp, referenceDate = new Date()) {
  if (!followUp) return 'None';
  if (followUp.status === 'Completed') return 'Completed';
  if (!followUp.dueDate) return 'None';

  const dueKey = toUtcDateKey(followUp.dueDate);
  const todayKey = getTodayDateKey(referenceDate);

  if (!dueKey) return 'None';
  if (dueKey < todayKey) return 'Overdue';
  if (dueKey === todayKey) return 'Due Today';
  return 'Upcoming';
}

/**
 * Synchronize Application.followUpDate and Application.followUpStatus with FollowUp records.
 */
export async function syncApplicationFollowUpSummary(applicationId, userId) {
  const pending = await FollowUp.findOne({
    applicationId,
    userId,
    status: 'Pending',
  }).sort({ dueDate: 1 });

  if (pending) {
    const indicator = computeFollowUpIndicator(pending);
    await Application.findByIdAndUpdate(applicationId, {
      followUpDate: pending.dueDate,
      followUpStatus: indicator,
    });
    return { followUpDate: pending.dueDate, followUpStatus: indicator };
  }

  const latestCompleted = await FollowUp.findOne({
    applicationId,
    userId,
    status: 'Completed',
  }).sort({ completedAt: -1, updatedAt: -1 });

  if (latestCompleted) {
    await Application.findByIdAndUpdate(applicationId, {
      followUpDate: latestCompleted.dueDate,
      followUpStatus: 'Completed',
    });
    return { followUpDate: latestCompleted.dueDate, followUpStatus: 'Completed' };
  }

  await Application.findByIdAndUpdate(applicationId, {
    followUpDate: null,
    followUpStatus: 'None',
  });
  return { followUpDate: null, followUpStatus: 'None' };
}
