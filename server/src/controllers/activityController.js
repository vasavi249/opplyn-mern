import Activity from '../models/Activity.js';
import Application from '../models/Application.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const listActivities = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
  const sortOrder = req.query.order === 'asc' ? 1 : -1;
  const query = { userId: req.user._id };

  if (req.query.activityType && req.query.activityType !== 'All') {
    query.activityType = req.query.activityType;
  }

  const activities = await Activity.find(query)
    .populate('applicationId', 'companyName jobRole status')
    .sort({ timestamp: sortOrder })
    .limit(limit)
    .lean();

  res.json({ success: true, activities });
});

export const listApplicationActivities = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;
  const app = await Application.findOne({ _id: applicationId, userId: req.user._id }).lean();
  if (!app) {
    throw new AppError('Application not found', 404);
  }

  const sortOrder = req.query.order === 'desc' ? -1 : 1;
  const activities = await Activity.find({
    userId: req.user._id,
    applicationId,
  })
    .sort({ timestamp: sortOrder })
    .lean();

  res.json({ success: true, activities });
});
