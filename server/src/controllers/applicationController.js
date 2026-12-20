import Application from '../models/Application.js';
import FollowUp from '../models/FollowUp.js';
import Interview from '../models/Interview.js';
import Preparation from '../models/Preparation.js';
import Activity from '../models/Activity.js';
import { APPLICATION_STAGES } from '../constants/stages.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../utils/activityLogger.js';
import {
  computeFollowUpIndicator,
  syncApplicationFollowUpSummary,
} from '../utils/followUpStatus.js';

function refreshFollowUpIndicator(appObj) {
  if (!appObj.followUpDate) {
    appObj.followUpStatus = 'None';
    return appObj;
  }
  if (appObj.followUpStatus !== 'Completed') {
    appObj.followUpStatus = computeFollowUpIndicator({
      dueDate: appObj.followUpDate,
      status: 'Pending',
    });
  }
  return appObj;
}

export const listApplications = asyncHandler(async (req, res) => {
  const { status, search, priority, workMode, sort = 'newest' } = req.query;

  const query = { userId: req.user._id };
  if (status && status !== 'All') {
    query.status = status;
  }
  if (priority && priority !== 'All') {
    query.priority = priority;
  }
  if (workMode && workMode !== 'All') {
    query.workMode = workMode;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    query.$or = [
      { companyName: regex },
      { jobRole: regex },
      { location: regex },
      { recruiterName: regex },
    ];
  }

  const sortMap = {
    newest: { appliedDate: -1, createdAt: -1 },
    oldest: { appliedDate: 1, createdAt: 1 },
    company: { companyName: 1 },
    updated: { updatedAt: -1 },
  };

  const apps = await Application.find(query)
    .sort(sortMap[sort] || sortMap.newest)
    .lean();

  const enriched = apps.map(refreshFollowUpIndicator);
  res.json({ success: true, applications: enriched });
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const app = await Application.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).lean();

  if (!app) {
    throw new AppError('Application not found', 404);
  }

  const [interviews, followUps, preparations, activities] = await Promise.all([
    Interview.find({ applicationId: app._id, userId: req.user._id })
      .sort({ interviewDate: 1 })
      .lean(),
    FollowUp.find({ applicationId: app._id, userId: req.user._id })
      .sort({ dueDate: 1 })
      .lean(),
    Preparation.find({ applicationId: app._id, userId: req.user._id })
      .sort({ updatedAt: -1 })
      .lean(),
    Activity.find({ applicationId: app._id, userId: req.user._id })
      .sort({ timestamp: 1 })
      .lean(),
  ]);

  const enrichedFollowUps = followUps.map((f) => ({
    ...f,
    indicator: computeFollowUpIndicator(f),
  }));

  res.json({
    success: true,
    application: refreshFollowUpIndicator(app),
    interviews,
    followUps: enrichedFollowUps,
    preparations,
    activities,
  });
});

export const createApplication = asyncHandler(async (req, res) => {
  const {
    companyName,
    jobRole,
    location,
    workMode,
    jobType,
    salaryRange,
    jobUrl,
    source,
    priority,
    status,
    appliedDate,
    recruiterName,
    recruiterEmail,
    notes,
    statusNote,
    followUpDate,
    suggestedIntervalDays,
    recruiterNote,
  } = req.body;

  if (!companyName || !jobRole) {
    throw new AppError('Company name and job role are required', 400);
  }

  const initialStatus = status || 'Application Submitted';
  if (!APPLICATION_STAGES.includes(initialStatus)) {
    throw new AppError(`Invalid application status: ${initialStatus}`, 400);
  }

  const appliedAt = appliedDate ? new Date(appliedDate) : new Date();
  const application = await Application.create({
    userId: req.user._id,
    companyName,
    jobRole,
    location,
    workMode,
    jobType,
    salaryRange,
    jobUrl,
    source,
    priority,
    status: initialStatus,
    appliedDate: appliedAt,
    recruiterName,
    recruiterEmail,
    notes,
    statusHistory: [
      {
        status: initialStatus,
        changedAt: appliedAt,
        note: statusNote || 'Application created',
      },
    ],
  });

  await logActivity({
    userId: req.user._id,
    applicationId: application._id,
    activityType: 'APPLICATION_CREATED',
    description: `Created application for ${application.jobRole} at ${application.companyName} (${initialStatus})`,
  });

  if (followUpDate) {
    await FollowUp.create({
      userId: req.user._id,
      applicationId: application._id,
      dueDate: new Date(followUpDate),
      suggestedIntervalDays: suggestedIntervalDays || null,
      recruiterNote: recruiterNote || '',
      status: 'Pending',
    });
    await syncApplicationFollowUpSummary(application._id, req.user._id);
    await logActivity({
      userId: req.user._id,
      applicationId: application._id,
      activityType: 'FOLLOWUP_ADDED',
      description: `Scheduled follow-up for ${application.companyName} on ${new Date(followUpDate).toISOString().slice(0, 10)}`,
    });
  }

  const fresh = await Application.findById(application._id).lean();
  res.status(201).json({
    success: true,
    application: refreshFollowUpIndicator(fresh),
  });
});

export const updateApplication = asyncHandler(async (req, res) => {
  const existing = await Application.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!existing) {
    throw new AppError('Application not found', 404);
  }

  const previousStatus = existing.status;
  const previousNotes = existing.notes || '';
  const incomingStatus = req.body.status;

  if (incomingStatus && !APPLICATION_STAGES.includes(incomingStatus)) {
    throw new AppError(`Invalid application status: ${incomingStatus}`, 400);
  }

  const editableFields = [
    'companyName',
    'jobRole',
    'location',
    'workMode',
    'jobType',
    'salaryRange',
    'jobUrl',
    'source',
    'priority',
    'appliedDate',
    'recruiterName',
    'recruiterEmail',
    'notes',
  ];

  let detailsModified = false;
  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      if (String(existing[field] ?? '') !== String(req.body[field] ?? '')) {
        detailsModified = true;
      }
      existing[field] = req.body[field];
    }
  }

  const statusChanged = Boolean(incomingStatus && incomingStatus !== previousStatus);
  const notesChanged = req.body.notes !== undefined && req.body.notes !== previousNotes;

  if (statusChanged) {
    existing.status = incomingStatus;
    const lastEntry = existing.statusHistory[existing.statusHistory.length - 1];
    if (!lastEntry || lastEntry.status !== incomingStatus) {
      existing.statusHistory.push({
        status: incomingStatus,
        changedAt: new Date(),
        note: req.body.statusNote ? String(req.body.statusNote).trim() : '',
      });
    }
  }

  await existing.save();

  if (statusChanged) {
    await logActivity({
      userId: req.user._id,
      applicationId: existing._id,
      activityType: 'STATUS_CHANGED',
      description: `Status changed from "${previousStatus}" to "${incomingStatus}" for ${existing.companyName}`,
    });
  }

  if (notesChanged) {
    await logActivity({
      userId: req.user._id,
      applicationId: existing._id,
      activityType: 'NOTES_UPDATED',
      description: `Updated application notes for ${existing.jobRole} at ${existing.companyName}`,
    });
  } else if (detailsModified && !statusChanged) {
    await logActivity({
      userId: req.user._id,
      applicationId: existing._id,
      activityType: 'APPLICATION_UPDATED',
      description: `Updated application details for ${existing.jobRole} at ${existing.companyName}`,
    });
  }

  if (req.body.followUpDate !== undefined) {
    if (req.body.followUpDate) {
      const dueDate = new Date(req.body.followUpDate);
      const pending = await FollowUp.findOne({
        applicationId: existing._id,
        userId: req.user._id,
        status: 'Pending',
      });

      if (pending) {
        pending.dueDate = dueDate;
        if (req.body.recruiterNote !== undefined) pending.recruiterNote = req.body.recruiterNote;
        if (req.body.suggestedIntervalDays !== undefined) {
          pending.suggestedIntervalDays = req.body.suggestedIntervalDays;
        }
        await pending.save();
      } else {
        await FollowUp.create({
          userId: req.user._id,
          applicationId: existing._id,
          dueDate,
          suggestedIntervalDays: req.body.suggestedIntervalDays || null,
          recruiterNote: req.body.recruiterNote || '',
          status: 'Pending',
        });
        await logActivity({
          userId: req.user._id,
          applicationId: existing._id,
          activityType: 'FOLLOWUP_ADDED',
          description: `Scheduled follow-up for ${existing.companyName} on ${dueDate.toISOString().slice(0, 10)}`,
        });
      }
      await syncApplicationFollowUpSummary(existing._id, req.user._id);
    }
  }

  const fresh = await Application.findById(existing._id).lean();
  res.json({
    success: true,
    application: refreshFollowUpIndicator(fresh),
  });
});

export const updateTimelineEntryNote = asyncHandler(async (req, res) => {
  const { id, entryId } = req.params;
  const { note } = req.body;

  if (note === undefined) {
    throw new AppError('Note content is required', 400);
  }

  const app = await Application.findOne({ _id: id, userId: req.user._id });
  if (!app) {
    throw new AppError('Application not found', 404);
  }

  const entry = app.statusHistory.id(entryId);
  if (!entry) {
    throw new AppError('Timeline entry not found', 404);
  }

  entry.note = String(note).trim();
  await app.save();

  await logActivity({
    userId: req.user._id,
    applicationId: app._id,
    activityType: 'NOTES_UPDATED',
    description: `Updated timeline note for stage "${entry.status}" at ${app.companyName}`,
  });

  res.json({
    success: true,
    application: refreshFollowUpIndicator(app.toObject()),
  });
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const app = await Application.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!app) {
    throw new AppError('Application not found', 404);
  }

  await Promise.all([
    FollowUp.deleteMany({ applicationId: app._id, userId: req.user._id }),
    Interview.deleteMany({ applicationId: app._id, userId: req.user._id }),
    Preparation.deleteMany({ applicationId: app._id, userId: req.user._id }),
    Activity.deleteMany({ applicationId: app._id, userId: req.user._id }),
  ]);

  res.json({ success: true, message: 'Application deleted successfully' });
});
