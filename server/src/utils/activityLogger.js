import Activity from '../models/Activity.js';

/**
 * Persist an activity entry for a job application.
 */
export async function logActivity({ userId, applicationId, activityType, description, timestamp }) {
  return Activity.create({
    userId,
    applicationId,
    activityType,
    description,
    timestamp: timestamp || new Date(),
  });
}
