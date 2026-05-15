'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { toast } from 'sonner';
import Link from 'next/link';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid } from 'recharts';
import { LayoutDashboard, Clock, CheckCircle, XCircle, Shield, Search, Filter, AlertTriangle, TrendingUp, BarChart3, Eye } from 'lucide-react';

const statusStyles: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  Verified: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  Resolved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  Fake: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const STATUS_TABS = ['All', 'Pending', 'Verified', 'Resolved', 'Fake'];
const HAZARD_TYPES = ['All', 'Tsunami', 'Storm Surge', 'Oil Spill', 'Cyclone', 'Flooding'];

export default function AdminPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!isLoading && (!user || user.role.toLowerCase() !== 'admin')) {
      router.push('/');
    }
  }, [user, isLoading, router]);

  const fetchData = async () => {
    try {
      const [reportsRes, statsRes] = await Promise.all([
        api.get('/reports'),
        api.get('/reports/stats')
      ]);
      setReports(reportsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch admin data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role.toLowerCase() === 'admin') fetchData();
  }, [user]);

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      await api.patch(`/reports/${id}/status`, { status });
      toast.success(`Report marked as ${status}`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (typeFilter !== 'All' && r.hazardType !== typeFilter) return false;
      if (searchQuery && !r.description?.toLowerCase().includes(searchQuery.toLowerCase()) && !r.hazardType.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [reports, statusFilter, typeFilter, searchQuery]);

  if (isLoading || loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  const typeChartData = stats?.byType
    ? Object.entries(stats.byType).map(([name, value]) => ({ name, count: value as number }))
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Admin Dashboard</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">Manage and monitor all hazard reports</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: 'Total Reports', value: stats.total, icon: BarChart3, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
            { label: 'Pending', value: stats.byStatus?.Pending || 0, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
            { label: 'Verified', value: stats.byStatus?.Verified || 0, icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
            { label: 'Resolved', value: stats.byStatus?.Resolved || 0, icon: Shield, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
            { label: 'AI Verified', value: stats.socialVerifiedCount, icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.bg} mb-2`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{stat.value}</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">{stat.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      {stats && (
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Reports by Type */}
          {typeChartData.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-4">Reports by Type</h3>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={typeChartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Reports Trend */}
          {stats.recentTrend?.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-4">Reports Over Time</h3>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.recentTrend}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="#3b82f660" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {/* Status Tabs */}
        <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
          {STATUS_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-zinc-400" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {HAZARD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reports..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-10 pr-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400"
          />
        </div>

        <span className="text-xs text-zinc-500 dark:text-zinc-400">{filteredReports.length} reports</span>
      </div>

      {/* Reports Table */}
      <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
              <tr>
                <th className="px-4 py-3 font-semibold text-zinc-600 dark:text-zinc-400">Report</th>
                <th className="px-4 py-3 font-semibold text-zinc-600 dark:text-zinc-400 hidden sm:table-cell">Reporter</th>
                <th className="px-4 py-3 font-semibold text-zinc-600 dark:text-zinc-400 hidden md:table-cell">Priority</th>
                <th className="px-4 py-3 font-semibold text-zinc-600 dark:text-zinc-400">Status</th>
                <th className="px-4 py-3 font-semibold text-zinc-600 dark:text-zinc-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredReports.map((report) => (
                <tr key={report._id} className="hover:bg-zinc-50 transition-colors dark:hover:bg-zinc-800/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {report.photoUrl ? (
                        <img src={`http://localhost:5000${report.photoUrl}`} alt="" className="h-10 w-10 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700 shrink-0" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 shrink-0">
                          <AlertTriangle className="h-5 w-5 text-zinc-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-zinc-900 dark:text-zinc-50">{report.hazardType}</div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[200px]">{report.description}</div>
                        <div className="text-[10px] text-zinc-400">{new Date(report.createdAt).toLocaleDateString()}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <div className="text-sm text-zinc-700 dark:text-zinc-300">{report.user?.name || 'Unknown'}</div>
                    <div className="text-xs text-zinc-400">Trust: {((report.user?.trustScore || 0) * 100).toFixed(0)}%</div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold ${
                        report.priorityScore > 0.7 ? 'text-red-600' : report.priorityScore > 0.5 ? 'text-orange-600' : 'text-green-600'
                      }`}>
                        {(report.priorityScore * 100).toFixed(0)}%
                      </span>
                      {report.isSocialVerified && (
                        <span className="text-[10px] font-bold text-blue-600">✓ AI</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[report.status] || ''}`}>
                      {report.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/reports/${report._id}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        title="View"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <select
                        value={report.status}
                        onChange={(e) => updateStatus(report._id, e.target.value)}
                        disabled={updating === report._id}
                        className="rounded-lg border border-zinc-200 bg-white py-1 pl-2 pr-6 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 disabled:opacity-50"
                      >
                        {['Pending', 'Verified', 'Resolved', 'Fake'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-zinc-400">
                    No reports match your filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
