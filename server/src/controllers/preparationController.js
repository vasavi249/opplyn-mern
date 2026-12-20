import Application from '../models/Application.js';
import Preparation from '../models/Preparation.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../utils/activityLogger.js';

export const listPreparations = asyncHandler(async (req, res) => {
  const { applicationId, category, search } = req.query;
  const query = { userId: req.user._id };

  if (applicationId) query.applicationId = applicationId;
  if (category && category !== 'All') query.category = category;
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    query.$or = [
      { question: regex },
      { answer: regex },
      { notes: regex },
      { experience: regex },
      { feedback: regex },
    ];
  }

  const preparations = await Preparation.find(query)
    .populate('applicationId', 'companyName jobRole status')
    .sort({ updatedAt: -1 })
    .lean();

  res.json({ success: true, preparations });
});

export const getPreparationById = asyncHandler(async (req, res) => {
  const prep = await Preparation.findOne({
    _id: req.params.id,
    userId: req.user._id,
  })
    .populate('applicationId', 'companyName jobRole status')
    .lean();

  if (!prep) {
    throw new AppError('Preparation note not found', 404);
  }

  res.json({ success: true, preparation: prep });
});

export const createPreparation = asyncHandler(async (req, res) => {
  const {
    applicationId,
    category,
    question,
    answer,
    notes,
    experience,
    feedback,
    interviewDate,
    interviewRound,
  } = req.body;

  if (!applicationId || !question) {
    throw new AppError('Application and question/topic are required', 400);
  }

  const app = await Application.findOne({ _id: applicationId, userId: req.user._id });
  if (!app) {
    throw new AppError('Linked application not found', 404);
  }

  const prep = await Preparation.create({
    userId: req.user._id,
    applicationId: app._id,
    category: category || 'Technical Round',
    question,
    answer: answer || '',
    notes: notes || '',
    experience: experience || '',
    feedback: feedback || '',
    interviewDate: interviewDate ? new Date(interviewDate) : null,
    interviewRound: interviewRound || '',
  });

  await logActivity({
    userId: req.user._id,
    applicationId: app._id,
    activityType: 'PREPARATION_ADDED',
    description: `Added ${prep.category} preparation note for ${app.companyName} (${app.jobRole})`,
  });

  const populated = await Preparation.findById(prep._id)
    .populate('applicationId', 'companyName jobRole status')
    .lean();

  res.status(201).json({ success: true, preparation: populated });
});

export const updatePreparation = asyncHandler(async (req, res) => {
  const existing = await Preparation.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!existing) {
    throw new AppError('Preparation note not found', 404);
  }

  const fields = [
    'applicationId',
    'category',
    'question',
    'answer',
    'notes',
    'experience',
    'feedback',
    'interviewDate',
    'interviewRound',
  ];

  if (req.body.applicationId && String(req.body.applicationId) !== String(existing.applicationId)) {
    const targetApp = await Application.findOne({
      _id: req.body.applicationId,
      userId: req.user._id,
    });
    if (!targetApp) {
      throw new AppError('Target linked application not found', 404);
    }
  }

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      if (field === 'interviewDate') {
        existing.interviewDate = req.body.interviewDate ? new Date(req.body.interviewDate) : null;
      } else {
        existing[field] = req.body[field];
      }
    }
  }

  await existing.save();

  const populated = await Preparation.findById(existing._id)
    .populate('applicationId', 'companyName jobRole status')
    .lean();

  await logActivity({
    userId: req.user._id,
    applicationId: existing.applicationId,
    activityType: 'NOTES_UPDATED',
    description: `Updated ${existing.category} preparation note for ${populated.applicationId?.companyName || 'application'}`,
  });

  res.json({ success: true, preparation: populated });
});

export const deletePreparation = asyncHandler(async (req, res) => {
  const deleted = await Preparation.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!deleted) {
    throw new AppError('Preparation note not found', 404);
  }

  res.json({ success: true, message: 'Preparation note deleted successfully' });
});
