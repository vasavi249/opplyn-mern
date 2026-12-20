import Application from '../models/Application.js';
import FollowUp from '../models/FollowUp.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../utils/activityLogger.js';
import {
  computeFollowUpIndicator,
  syncApplicationFollowUpSummary,
} from '../utils/followUpStatus.js';

export const listFollowUps = asyncHandler(async (req, res) => {
  const { indicator, applicationId } = req.query;
  const query = { userId: req.user._id };
  if (applicationId) query.applicationId = applicationId;

  const followUps = await FollowUp.find(query)
    .populate('applicationId', 'companyName jobRole status recruiterName recruiterEmail appliedDate')
    .sort({ status: -1, dueDate: 1 })
    .lean();

  const enriched = followUps
    .filter((item) => item.applicationId)
    .map((item) => ({
      ...item,
      indicator: computeFollowUpIndicator(item),
    }));

  const filtered =
    indicator && indicator !== 'All'
      ? enriched.filter((item) => item.indicator === indicator)
      : enriched;

  const summary = {
    upcoming: enriched.filter((f) => f.indicator === 'Upcoming').length,
    dueToday: enriched.filter((f) => f.indicator === 'Due Today').length,
    overdue: enriched.filter((f) => f.indicator === 'Overdue').length,
    completed: enriched.filter((f) => f.indicator === 'Completed').length,
  };

  res.json({ success: true, followUps: filtered, summary });
});

export const createFollowUp = asyncHandler(async (req, res) => {
  const { applicationId, dueDate, suggestedIntervalDays, recruiterNote } = req.body;

  if (!applicationId || !dueDate) {
    throw new AppError('Application and follow-up due date are required', 400);
  }

  const app = await Application.findOne({ _id: applicationId, userId: req.user._id });
  if (!app) {
    throw new AppError('Linked application not found', 404);
  }

  const parsedDueDate = new Date(dueDate);
  if (Number.isNaN(parsedDueDate.getTime())) {
    throw new AppError('Invalid follow-up date', 400);
  }

  const followUp = await FollowUp.create({
    userId: req.user._id,
    applicationId: app._id,
    dueDate: parsedDueDate,
    suggestedIntervalDays: suggestedIntervalDays ?? null,
    recruiterNote: recruiterNote || '',
    status: 'Pending',
  });

  await syncApplicationFollowUpSummary(app._id, req.user._id);

  await logActivity({
    userId: req.user._id,
    applicationId: app._id,
    activityType: 'FOLLOWUP_ADDED',
    description: `Follow-up scheduled for ${app.companyName} (${parsedDueDate.toISOString().slice(0, 10)})`,
  });

  const populated = await FollowUp.findById(followUp._id)
    .populate('applicationId', 'companyName jobRole status recruiterName recruiterEmail appliedDate')
    .lean();

  res.status(201).json({
    success: true,
    followUp: {
      ...populated,
      indicator: computeFollowUpIndicator(populated),
    },
  });
});

export const updateFollowUp = asyncHandler(async (req, res) => {
  const followUp = await FollowUp.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!followUp) {
    throw new AppError('Follow-up not found', 404);
  }

  const app = await Application.findById(followUp.applicationId);
  const previousStatus = followUp.status;
  const previousNote = followUp.recruiterNote || '';

  if (req.body.dueDate !== undefined) {
    const parsed = new Date(req.body.dueDate);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Invalid follow-up date', 400);
    }
    followUp.dueDate = parsed;
  }

  if (req.body.suggestedIntervalDays !== undefined) {
    followUp.suggestedIntervalDays = req.body.suggestedIntervalDays;
  }

  if (req.body.recruiterNote !== undefined) {
    followUp.recruiterNote = req.body.recruiterNote;
  }

  if (req.body.status !== undefined) {
    if (!['Pending', 'Completed'].includes(req.body.status)) {
      throw new AppError('Invalid follow-up status', 400);
    }
    followUp.status = req.body.status;
    followUp.completedAt = req.body.status === 'Completed' ? new Date() : null;
  }

  await followUp.save();
  await syncApplicationFollowUpSummary(followUp.applicationId, req.user._id);

  if (previousStatus !== 'Completed' && followUp.status === 'Completed') {
    await logActivity({
      userId: req.user._id,
      applicationId: followUp.applicationId,
      activityType: 'FOLLOWUP_COMPLETED',
      description: `Completed follow-up for ${app?.companyName || 'application'}`,
    });
  } else if (req.body.recruiterNote !== undefined && req.body.recruiterNote !== previousNote) {
    await logActivity({
      userId: req.user._id,
      applicationId: followUp.applicationId,
      activityType: 'NOTES_UPDATED',
      description: `Updated recruiter communication note for ${app?.companyName || 'application'}`,
    });
  }

  const populated = await FollowUp.findById(followUp._id)
    .populate('applicationId', 'companyName jobRole status recruiterName recruiterEmail appliedDate')
    .lean();

  res.json({
    success: true,
    followUp: {
      ...populated,
      indicator: computeFollowUpIndicator(populated),
    },
  });
});

export const deleteFollowUp = asyncHandler(async (req, res) => {
  const followUp = await FollowUp.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!followUp) {
    throw new AppError('Follow-up not found', 404);
  }

  await syncApplicationFollowUpSummary(followUp.applicationId, req.user._id);
  res.json({ success: true, message: 'Follow-up deleted successfully' });
});
