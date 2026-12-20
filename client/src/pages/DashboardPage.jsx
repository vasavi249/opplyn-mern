import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BellRing,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { applicationsAPI, dashboardAPI, followUpsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import FollowUpBadge from '../components/FollowUpBadge';
import ActivityFeed from '../components/ActivityFeed';
import ApplicationModal from '../components/ApplicationModal';
import { formatDate } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardAPI.getDashboard();
      setData(res.dashboard);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleCreateApp = async (payload) => {
    await applicationsAPI.create(payload);
    await fetchDashboard();
  };

  const handleCompleteFollowUp = async (followUpId) => {
    try {
      await followUpsAPI.update(followUpId, { status: 'Completed' });
      await fetchDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading your dashboard..." />;
  if (error && !data) return <ErrorState message={error} onRetry={fetchDashboard} />;

  const stats = data?.stats || {};
  const journey = data?.journeySummary || [];
  const totalApps = stats.totalApplications || 0;

  const kpiCards = [
    {
      label: 'Total Applications',
      value: stats.totalApplications ?? 0,
      icon: Briefcase,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Active Applications',
      value: stats.activeApplications ?? 0,
      icon: TrendingUp,
      tone: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Interviews Scheduled',
      value: stats.interviewsScheduled ?? 0,
      icon: CalendarClock,
      tone: 'bg-violet-50 text-violet-600',
    },
    {
      label: 'Offers Received',
      value: stats.offersReceived ?? 0,
      icon: Award,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Rejected Applications',
      value: stats.rejectedApplications ?? 0,
      icon: XCircle,
      tone: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time overview of your opportunity pipeline, follow-ups, and momentum.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Application
          </button>
          <Link
            to="/applications"
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            View Applications
          </Link>
          <Link
            to="/interviews"
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Manage Interviews
          </Link>
          <Link
            to="/followups"
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            View Follow-ups
          </Link>
          <Link
            to="/insights"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            Career Insights
          </Link>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchDashboard} />}

      {/* Reminder banner inside dashboard when follow-ups are due today or overdue */}
      {(stats.overdueFollowUpsCount > 0 || stats.dueTodayFollowUpsCount > 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-amber-900">
            <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Follow-up reminder:{' '}
              {stats.overdueFollowUpsCount > 0 && (
                <strong>{stats.overdueFollowUpsCount} overdue</strong>
              )}
              {stats.overdueFollowUpsCount > 0 && stats.dueTodayFollowUpsCount > 0 && ' and '}
              {stats.dueTodayFollowUpsCount > 0 && (
                <strong>{stats.dueTodayFollowUpsCount} due today</strong>
              )}
              . Stay proactive with recruiters!
            </span>
          </div>
          <Link
            to="/followups"
            className="text-xs font-semibold text-amber-900 underline hover:text-amber-700"
          >
            Open Follow-ups
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpiCards.map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tone}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {/* Follow-up Panels: Upcoming vs Overdue separately */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Follow-ups
              </h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium tabular-nums">
                {stats.upcomingFollowUpsCount ?? 0}
              </span>
            </div>
            <Link to="/followups" className="text-xs font-medium text-indigo-600 hover:underline">
              Manage all
            </Link>
          </div>

          {data?.upcomingFollowUps?.length ? (
            <ul className="divide-y divide-slate-100">
              {data.upcomingFollowUps.map((f) => (
                <li key={f._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/applications/${f.applicationId?._id}`}
                      className="text-sm font-medium text-slate-900 hover:text-indigo-600 truncate block"
                    >
                      {f.applicationId?.companyName} — {f.applicationId?.jobRole}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Due {formatDate(f.dueDate)}
                      {f.recruiterNote ? ` • ${f.recruiterNote}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <FollowUpBadge indicator={f.indicator} />
                    <button
                      onClick={() => handleCompleteFollowUp(f._id)}
                      title="Mark completed"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              No upcoming follow-ups scheduled.
            </p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-rose-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Overdue Follow-ups
              </h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-medium tabular-nums">
                {stats.overdueFollowUpsCount ?? 0}
              </span>
            </div>
            <Link to="/followups" className="text-xs font-medium text-rose-600 hover:underline">
              Review overdue
            </Link>
          </div>

          {data?.overdueFollowUps?.length ? (
            <ul className="divide-y divide-slate-100">
              {data.overdueFollowUps.map((f) => (
                <li key={f._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/applications/${f.applicationId?._id}`}
                      className="text-sm font-medium text-slate-900 hover:text-indigo-600 truncate block"
                    >
                      {f.applicationId?.companyName} — {f.applicationId?.jobRole}
                    </Link>
                    <p className="text-xs text-rose-600 mt-0.5">
                      Was due {formatDate(f.dueDate)}
                      {f.recruiterNote ? ` • ${f.recruiterNote}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <FollowUpBadge indicator="Overdue" />
                    <button
                      onClick={() => handleCompleteFollowUp(f._id)}
                      title="Mark completed"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              All caught up! No overdue follow-ups.
            </p>
          )}
        </div>
      </div>

      {/* Journey Summary + Monthly Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Application Journey Summary
          </h2>
          {totalApps > 0 ? (
            <div className="space-y-2.5">
              {journey.map((item) => {
                const pct = totalApps > 0 ? Math.round((item.count / totalApps) * 100) : 0;
                return (
                  <div key={item.stage}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">{item.stage}</span>
                      <span className="text-slate-500 tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-10 text-center">
              Add your first application to visualize your pipeline stages.
            </p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Monthly Application Trend
          </h2>
          {data?.monthlyTrend?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="applications"
                    name="Applications"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#4f46e5' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-16 text-center">
              Not enough monthly records yet to plot a trend.
            </p>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900">Recent Activities</h2>
          <Link to="/applications" className="text-xs font-medium text-indigo-600 hover:underline">
            View applications
          </Link>
        </div>
        <ActivityFeed activities={data?.recentActivities || []} />
      </div>

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateApp}
      />
    </div>
  );
}
