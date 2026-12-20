import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Filter, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { insightsAPI } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';

const PIE_COLORS = [
  '#4f46e5',
  '#0284c7',
  '#0891b2',
  '#7c3aed',
  '#10b981',
  '#16a34a',
  '#e11d48',
  '#f59e0b',
  '#64748b',
];

export default function CareerInsightsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [overview, setOverview] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [conversion, setConversion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      };
      const [ovRes, moRes, cvRes] = await Promise.all([
        insightsAPI.getOverview(params),
        insightsAPI.getMonthly(params),
        insightsAPI.getConversion(params),
      ]);
      setOverview(ovRes.overview);
      setMonthly(moRes.monthly || []);
      setConversion(cvRes.conversion);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const resetDates = () => {
    setStartDate('');
    setEndDate('');
  };

  if (loading) return <LoadingState message="Calculating career analytics from MongoDB..." />;
  if (error && !overview) return <ErrorState message={error} onRetry={loadInsights} />;

  const hasData = (overview?.totalApplications || 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Career Insights & Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live conversion rates, trends, and pipeline distribution calculated directly from your MongoDB records.
          </p>
        </div>

        {/* Date Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2.5 shadow-sm">
          <Filter className="w-4 h-4 text-slate-400 ml-1" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          {(startDate || endDate) && (
            <button
              onClick={resetDates}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-600 px-2 py-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadInsights} />}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Submitted', value: overview?.totalApplications ?? 0 },
          { label: 'Interviews Received', value: overview?.interviewsReceived ?? 0 },
          { label: 'Offers Received', value: overview?.offersReceived ?? 0 },
          { label: 'Rejections', value: overview?.rejections ?? 0 },
          {
            label: 'Interview Conversion',
            value: `${overview?.interviewConversionRate ?? 0}%`,
          },
          { label: 'Offer Conversion', value: `${overview?.offerConversionRate ?? 0}%` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title="Insufficient data for analytics"
          description="No applications match the selected range yet. Add applications to unlock real conversion rates and trend charts."
        />
      ) : (
        <>
          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Application Trend Line Chart */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Monthly Application Trend
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Applications submitted per month
              </p>
              {monthly.length > 0 ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="applications"
                        name="Applications"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-16 text-center">
                  Not enough monthly records to chart.
                </p>
              )}
            </div>

            {/* Application Status Donut Chart */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Application Status Distribution
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Share of applications across current stages
              </p>
              {overview.statusDistribution?.length > 0 ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={overview.statusDistribution}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={2}
                      >
                        {overview.statusDistribution.map((entry, idx) => (
                          <Cell
                            key={entry.status}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name, props) => [
                          `${value} (${props.payload.percentage}%)`,
                          name,
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-16 text-center">
                  No status distribution data available.
                </p>
              )}
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Interview Conversion Bar Chart */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Interview Conversion Funnel
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Applications advancing through key milestones
              </p>
              {conversion?.funnel?.length > 0 ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={conversion.funnel}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip
                        formatter={(value, _name, props) => [
                          `${value} (${props.payload.rate}%)`,
                          'Applications',
                        ]}
                      />
                      <Bar dataKey="count" name="Applications" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-16 text-center">
                  No conversion data available.
                </p>
              )}
            </div>

            {/* Application Activity Chart */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Application Activity Comparison
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Monthly applications vs. interviews & offers
              </p>
              {monthly.length > 0 ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="applications"
                        name="Applications"
                        fill="#4f46e5"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="interviews"
                        name="Interviews"
                        fill="#0284c7"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="offers"
                        name="Offers"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-16 text-center">
                  No monthly activity data yet.
                </p>
              )}
            </div>
          </div>

          {/* Roles & Companies Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Most Frequently Applied Job Roles
              </h2>
              {overview.topJobRoles?.length ? (
                <ul className="divide-y divide-slate-100 text-sm">
                  {overview.topJobRoles.map((item) => (
                    <li key={item.role} className="py-2.5 flex items-center justify-between">
                      <span className="font-medium text-slate-800">{item.role}</span>
                      <span className="text-slate-600 tabular-nums">
                        {item.count} ({item.percentage}%)
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No role data yet.</p>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Company-wise Application Distribution
              </h2>
              {overview.companyDistribution?.length ? (
                <ul className="divide-y divide-slate-100 text-sm">
                  {overview.companyDistribution.map((item) => (
                    <li key={item.company} className="py-2.5 flex items-center justify-between">
                      <span className="font-medium text-slate-800">{item.company}</span>
                      <span className="text-slate-600 tabular-nums">
                        {item.count} ({item.percentage}%)
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No company data yet.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
