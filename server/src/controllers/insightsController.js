import Application from '../models/Application.js';
import Interview from '../models/Interview.js';
import {
  ACTIVE_STAGES,
  APPLICATION_STAGES,
  INTERVIEW_REACHED_STAGES,
  OFFER_REACHED_STAGES,
} from '../constants/stages.js';
import { asyncHandler } from '../middleware/errorHandler.js';

function buildDateFilter(startDate, endDate, fieldName = 'appliedDate') {
  const range = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) range.$gte = start;
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      end.setUTCHours(23, 59, 59, 999);
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? { [fieldName]: range } : {};
}

function hasStageReached(app, targetStages) {
  if (targetStages.includes(app.status)) return true;
  if (Array.isArray(app.statusHistory)) {
    return app.statusHistory.some((h) => targetStages.includes(h.status));
  }
  return false;
}

function roundPercent(numerator, denominator) {
  if (!denominator) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

export const getOverviewInsights = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = buildDateFilter(startDate, endDate, 'appliedDate');
  const query = { userId: req.user._id, ...dateFilter };

  const apps = await Application.find(query).lean();
  const appIds = apps.map((a) => a._id);
  const interviews = appIds.length
    ? await Interview.find({ userId: req.user._id, applicationId: { $in: appIds } }).lean()
    : [];

  const interviewedAppIds = new Set(interviews.map((i) => String(i.applicationId)));

  const totalApplications = apps.length;
  const activeApplications = apps.filter((a) => ACTIVE_STAGES.includes(a.status)).length;
  const interviewsReceived = apps.filter(
    (a) => hasStageReached(a, INTERVIEW_REACHED_STAGES) || interviewedAppIds.has(String(a._id))
  ).length;
  const offersReceived = apps.filter((a) => hasStageReached(a, OFFER_REACHED_STAGES)).length;
  const rejections = apps.filter((a) => a.status === 'Rejected').length;

  const interviewConversionRate = roundPercent(interviewsReceived, totalApplications);
  const offerConversionRate = roundPercent(offersReceived, totalApplications);
  const offerFromInterviewRate = roundPercent(offersReceived, interviewsReceived);

  const statusMap = new Map();
  for (const stage of APPLICATION_STAGES) {
    statusMap.set(stage, 0);
  }
  const roleMap = new Map();
  const companyMap = new Map();

  for (const app of apps) {
    statusMap.set(app.status, (statusMap.get(app.status) || 0) + 1);
    const role = (app.jobRole || 'Unspecified').trim();
    roleMap.set(role, (roleMap.get(role) || 0) + 1);
    const company = (app.companyName || 'Unspecified').trim();
    companyMap.set(company, (companyMap.get(company) || 0) + 1);
  }

  const statusDistribution = Array.from(statusMap.entries())
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({
      status,
      count,
      percentage: roundPercent(count, totalApplications),
    }));

  const topJobRoles = Array.from(roleMap.entries())
    .map(([role, count]) => ({ role, count, percentage: roundPercent(count, totalApplications) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const companyDistribution = Array.from(companyMap.entries())
    .map(([company, count]) => ({ company, count, percentage: roundPercent(count, totalApplications) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  res.json({
    success: true,
    overview: {
      totalApplications,
      activeApplications,
      interviewsReceived,
      offersReceived,
      rejections,
      interviewConversionRate,
      offerConversionRate,
      offerFromInterviewRate,
      statusDistribution,
      topJobRoles,
      companyDistribution,
    },
  });
});

export const getMonthlyInsights = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const appDateFilter = buildDateFilter(startDate, endDate, 'appliedDate');
  const interviewDateFilter = buildDateFilter(startDate, endDate, 'interviewDate');

  const [apps, interviews] = await Promise.all([
    Application.find({ userId: req.user._id, ...appDateFilter }).lean(),
    Interview.find({ userId: req.user._id, ...interviewDateFilter }).lean(),
  ]);

  const monthBuckets = new Map();

  const ensureBucket = (dateVal) => {
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return null;
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    if (!monthBuckets.has(key)) {
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      });
      monthBuckets.set(key, {
        monthKey: key,
        monthLabel: label,
        applications: 0,
        interviews: 0,
        offers: 0,
      });
    }
    return monthBuckets.get(key);
  };

  for (const app of apps) {
    const bucket = ensureBucket(app.appliedDate || app.createdAt);
    if (bucket) {
      bucket.applications += 1;
      if (hasStageReached(app, OFFER_REACHED_STAGES)) {
        bucket.offers += 1;
      }
    }
  }

  for (const interview of interviews) {
    const bucket = ensureBucket(interview.interviewDate || interview.createdAt);
    if (bucket) {
      bucket.interviews += 1;
    }
  }

  const monthly = Array.from(monthBuckets.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  res.json({ success: true, monthly });
});

export const getConversionInsights = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = buildDateFilter(startDate, endDate, 'appliedDate');
  const apps = await Application.find({ userId: req.user._id, ...dateFilter }).lean();
  const appIds = apps.map((a) => a._id);
  const interviews = appIds.length
    ? await Interview.find({ userId: req.user._id, applicationId: { $in: appIds } }).lean()
    : [];
  const interviewedAppIds = new Set(interviews.map((i) => String(i.applicationId)));

  const total = apps.length;
  const assessments = apps.filter((a) =>
    hasStageReached(a, [
      'Assessment Received',
      'Assessment Completed',
      'Interview Scheduled',
      'Interview Completed',
      'Offer Received',
      'Selected',
    ])
  ).length;
  const reachedInterviews = apps.filter(
    (a) => hasStageReached(a, INTERVIEW_REACHED_STAGES) || interviewedAppIds.has(String(a._id))
  ).length;
  const offers = apps.filter((a) => hasStageReached(a, OFFER_REACHED_STAGES)).length;
  const selected = apps.filter((a) => a.status === 'Selected').length;

  const funnel = [
    { stage: 'Submitted', count: total, rate: total > 0 ? 100 : 0 },
    { stage: 'Assessment', count: assessments, rate: roundPercent(assessments, total) },
    { stage: 'Interview', count: reachedInterviews, rate: roundPercent(reachedInterviews, total) },
    { stage: 'Offer', count: offers, rate: roundPercent(offers, total) },
    { stage: 'Selected', count: selected, rate: roundPercent(selected, total) },
  ];

  res.json({
    success: true,
    conversion: {
      totalApplications: total,
      funnel,
      interviewConversionRate: roundPercent(reachedInterviews, total),
      offerConversionRate: roundPercent(offers, total),
      selectionRate: roundPercent(selected, total),
    },
  });
});
