import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { APPLICATION_STAGES } from '../constants/stages';
import { applicationsAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FollowUpBadge from '../components/FollowUpBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import ApplicationModal from '../components/ApplicationModal';
import { formatDate } from '../utils/formatters';

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sort, setSort] = useState('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await applicationsAPI.list({
        search: search || undefined,
        status: statusFilter,
        priority: priorityFilter,
        sort,
      });
      setApplications(res.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, sort]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleSave = async (payload) => {
    if (editingApp?._id) {
      await applicationsAPI.update(editingApp._id, payload);
    } else {
      await applicationsAPI.create(payload);
    }
    await loadApplications();
  };

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete application for ${app.jobRole} at ${app.companyName}?`)) {
      return;
    }
    try {
      await applicationsAPI.remove(app._id);
      await loadApplications();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track every opportunity, stage progression, and follow-up schedule.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingApp(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Application
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, location..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="All">All Stages</option>
          {APPLICATION_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="All">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="newest">Newest Applied</option>
          <option value="oldest">Oldest Applied</option>
          <option value="updated">Recently Updated</option>
          <option value="company">Company (A–Z)</option>
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={loadApplications} />}

      {loading ? (
        <LoadingState message="Loading applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications found"
          description="Start building your opportunity pipeline by adding a job application."
          action={
            <button
              onClick={() => {
                setEditingApp(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              Add First Application
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Company & Role</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Applied</th>
                  <th className="py-3 px-4">Follow-up</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/applications/${app._id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {app.companyName}
                        </Link>
                        {app.jobUrl && (
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-400 hover:text-indigo-600"
                            title="Open job posting"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {app.jobRole} • {app.workMode} ({app.location || 'Remote'})
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {formatDate(app.appliedDate)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {app.followUpDate ? (
                        <div className="flex flex-col gap-1 items-start">
                          <FollowUpBadge indicator={app.followUpStatus} />
                          <span className="text-[11px] text-slate-500">
                            {formatDate(app.followUpDate)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Not set</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                          app.priority === 'High'
                            ? 'bg-rose-50 text-rose-700'
                            : app.priority === 'Low'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {app.priority}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/applications/${app._id}`}
                          title="View Details & Timeline"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => {
                            setEditingApp(app);
                            setModalOpen(true);
                          }}
                          title="Edit"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(app)}
                          title="Delete"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        initialData={editingApp}
      />
    </div>
  );
}
