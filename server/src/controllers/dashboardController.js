import Application from '../models/Application.js';
import FollowUp from '../models/FollowUp.js';
import Interview from '../models/Interview.js';
import Activity from '../models/Activity.js';
import { ACTIVE_STAGES, APPLICATION_STAGES, OFFER_REACHED_STAGES } from '../constants/stages.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { computeFollowUpIndicator } from '../utils/followUpStatus.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();

  const [applications, followUps, interviews, recentActivities] = await Promise.all([
    Application.find({ userId }).lean(),
    FollowUp.find({ userId })
      .populate('applicationId', 'companyName jobRole status recruiterName recruiterEmail')
      .sort({ dueDate: 1 })
      .lean(),
    Interview.find({ userId }).sort({ interviewDate: 1 }).lean(),
    Activity.find({ userId })
      .populate('applicationId', 'companyName jobRole status')
      .sort({ timestamp: -1 })
      .limit(10)
      .lean(),
  ]);

  const totalApplications = applications.length;
  const activeApplications = applications.filter((a) => ACTIVE_STAGES.includes(a.status)).length;
  const upcomingInterviews = interviews.filter((i) => new Date(i.interviewDate) >= now);
  const appsInInterviewStage = applications.filter((a) => a.status === 'Interview Scheduled').length;
  const interviewsScheduled = Math.max(upcomingInterviews.length, appsInInterviewStage);
  const offersReceived = applications.filter((a) => OFFER_REACHED_STAGES.includes(a.status)).length;
  const rejectedApplications = applications.filter((a) => a.status === 'Rejected').length;

  const validFollowUps = followUps
    .filter((f) => f.applicationId)
    .map((f) => ({ ...f, indicator: computeFollowUpIndicator(f, now) }));

  const overdueFollowUps = validFollowUps.filter((f) => f.indicator === 'Overdue');
  const dueTodayFollowUps = validFollowUps.filter((f) => f.indicator === 'Due Today');
  const upcomingFollowUps = validFollowUps.filter(
    (f) => f.indicator === 'Upcoming' || f.indicator === 'Due Today'
  );

  const stageCounts = new Map(APPLICATION_STAGES.map((s) => [s, 0]));
  for (const app of applications) {
    stageCounts.set(app.status, (stageCounts.get(app.status) || 0) + 1);
  }
  const journeySummary = APPLICATION_STAGES.map((stage) => ({
    stage,
    count: stageCounts.get(stage) || 0,
  }));

  const monthMap = new Map();
  for (const app of applications) {
    const d = new Date(app.appliedDate || app.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        monthKey: key,
        monthLabel: d.toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        }),
        applications: 0,
      });
    }
    monthMap.get(key).applications += 1;
  }

  const monthlyTrend = Array.from(monthMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  res.json({
    success: true,
    dashboard: {
      stats: {
        totalApplications,
        activeApplications,
        interviewsScheduled,
        offersReceived,
        rejectedApplications,
        upcomingFollowUpsCount: upcomingFollowUps.length,
        dueTodayFollowUpsCount: dueTodayFollowUps.length,
        overdueFollowUpsCount: overdueFollowUps.length,
      },
      upcomingFollowUps: upcomingFollowUps.slice(0, 6),
      overdueFollowUps: overdueFollowUps.slice(0, 6),
      upcomingInterviews: upcomingInterviews.slice(0, 5),
      recentActivities,
      journeySummary,
      monthlyTrend,
    },
  });
});
