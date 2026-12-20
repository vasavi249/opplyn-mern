import Application from '../models/Application.js';
import Interview from '../models/Interview.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../utils/activityLogger.js';

export const listInterviews = asyncHandler(async (req, res) => {
  const { applicationId, interviewType } = req.query;
  const query = { userId: req.user._id };
  if (applicationId) query.applicationId = applicationId;
  if (interviewType && interviewType !== 'All') query.interviewType = interviewType;

  const interviews = await Interview.find(query)
    .populate('applicationId', 'companyName jobRole status')
    .sort({ interviewDate: 1 })
    .lean();

  res.json({ success: true, interviews });
});

export const createInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    companyName,
    jobRole,
    interviewDate,
    interviewType,
    interviewRound,
    meetingLink,
    preparationNotes,
    feedback,
  } = req.body;

  if (!applicationId || !interviewDate) {
    throw new AppError('Application and interview date are required', 400);
  }

  const app = await Application.findOne({ _id: applicationId, userId: req.user._id });
  if (!app) {
    throw new AppError('Linked application not found', 404);
  }

  const interview = await Interview.create({
    userId: req.user._id,
    applicationId: app._id,
    companyName: companyName || app.companyName,
    jobRole: jobRole || app.jobRole,
    interviewDate: new Date(interviewDate),
    interviewType: interviewType || 'Technical',
    interviewRound: interviewRound || 'Round 1',
    meetingLink: meetingLink || '',
    preparationNotes: preparationNotes || '',
    feedback: feedback || '',
  });

  await logActivity({
    userId: req.user._id,
    applicationId: app._id,
    activityType: 'INTERVIEW_SCHEDULED',
    description: `Scheduled ${interview.interviewType} (${interview.interviewRound}) with ${interview.companyName}`,
  });

  const populated = await Interview.findById(interview._id)
    .populate('applicationId', 'companyName jobRole status')
    .lean();

  res.status(201).json({ success: true, interview: populated });
});

export const updateInterview = asyncHandler(async (req, res) => {
  const existing = await Interview.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!existing) {
    throw new AppError('Interview record not found', 404);
  }

  const fields = [
    'companyName',
    'jobRole',
    'interviewDate',
    'interviewType',
    'interviewRound',
    'meetingLink',
    'preparationNotes',
    'feedback',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      existing[field] =
        field === 'interviewDate' ? new Date(req.body[field]) : req.body[field];
    }
  }

  await existing.save();

  await logActivity({
    userId: req.user._id,
    applicationId: existing.applicationId,
    activityType: 'INTERVIEW_UPDATED',
    description: `Updated ${existing.interviewType} (${existing.interviewRound}) details for ${existing.companyName}`,
  });

  const populated = await Interview.findById(existing._id)
    .populate('applicationId', 'companyName jobRole status')
    .lean();

  res.json({ success: true, interview: populated });
});

export const deleteInterview = asyncHandler(async (req, res) => {
  const deleted = await Interview.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!deleted) {
    throw new AppError('Interview record not found', 404);
  }

  res.json({ success: true, message: 'Interview deleted successfully' });
});
