'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  Activity,
  Waves,
  Database,
  Download,
  FileText,
  CheckCircle,
  AlertTriangle,
  Shield,
  Compass,
  MapPin,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  Layers,
  ArrowUpDown
} from 'lucide-react';

interface IncoisSummary {
  total: number;
  highRisk: number;
  socialVerifiedCount: number;
  corroborationRate: number;
  avgPriority: number;
  avgSentiment: number;
  arabianSeaCount: number;
  bayOfBengalCount: number;
}

interface IncoisAnalyticsData {
  summary: IncoisSummary;
  byType: { hazardType: string; count: number; avgSeverity: number; avgPriority: number }[];
  byStatus: Record<string, number>;
  severityDist: { severity: string; count: number }[];
  recentTrend: { date: string; count: number; avgPriority: number }[];
  correlationData: {
    id: string;
    hazardType: string;
    severity: number;
    priorityScore: number;
    sentiment: number | null;
    isSocialVerified: boolean;
    status: string;
    lat?: number;
    lng?: number;
    createdAt: string;
  }[];
  recentObservations: any[];
}

const BASIN_COLORS = ['#0284c7', '#0d9488']; // Blue (Arabian Sea), Teal (Bay of Bengal)
const HAZARD_COLORS: Record<string, string> = {
  'Tsunami': '#ef4444',
  'Storm Surge': '#f97316',
  'Cyclone': '#8b5cf6',
  'Oil Spill': '#eab308',
  'Flooding': '#06b6d4',
};

export default function AnalystPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<IncoisAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [filterHazard, setFilterHazard] = useState('All');
  const [filterSeverity, setFilterSeverity] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && (!user || (user.role.toLowerCase() !== 'analyst' && user.role.toLowerCase() !== 'admin'))) {
      router.push('/');
    }
  }, [user, isLoading, router]);

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      const res = await api.get('/analytics/incois');
      setData(res.data);
    } catch (err) {
      console.error('Failed to fetch INCOIS analytics:', err);
      toast.error('Failed to load oceanographic analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user && (user.role.toLowerCase() === 'analyst' || user.role.toLowerCase() === 'admin')) {
      fetchAnalytics();
    }
  }, [user]);

  const handleExport = async (format: 'csv' | 'json') => {
    setExporting(format);
    try {
      let url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/analytics/export?format=${format}`;
      if (filterHazard !== 'All') url += `&hazardType=${encodeURIComponent(filterHazard)}`;
      if (filterSeverity !== 'All') url += `&minSeverity=${filterSeverity}`;

      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `incois_coastal_research_${Date.now()}.${format}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Exporting ${format.toUpperCase()} dataset...`);
    } catch (err) {
      toast.error(`Failed to export ${format.toUpperCase()}`);
    } finally {
      setExporting(null);
    }
  };

  const filteredObservations = useMemo(() => {
    if (!data?.correlationData) return [];
    return data.correlationData.filter((item) => {
      if (filterHazard !== 'All' && item.hazardType !== filterHazard) return false;
      if (filterSeverity !== 'All' && item.severity < parseInt(filterSeverity)) return false;
      if (filterStatus !== 'All' && item.status !== filterStatus) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchType = item.hazardType.toLowerCase().includes(q);
        const matchId = item.id.toLowerCase().includes(q);
        if (!matchType && !matchId) return false;
      }
      return true;
    });
  }, [data, filterHazard, filterSeverity, filterStatus, searchQuery]);

  if (isLoading || loading || !user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
        <p className="text-sm font-medium text-zinc-500">Loading INCOIS Oceanographic Intelligence Portal...</p>
      </div>
    );
  }

  const basinPieData = data ? [
    { name: 'Arabian Sea (West Coast)', value: data.summary.arabianSeaCount || 0 },
    { name: 'Bay of Bengal (East Coast)', value: data.summary.bayOfBengalCount || 0 },
  ] : [];

  return (
    <div className="min-h-screen bg-zinc-50/50 pb-16 dark:bg-zinc-950/50">
      {/* Top Banner / INCOIS Official Header */}
      <header className="border-b border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-teal-800 dark:bg-teal-900/40 dark:text-teal-300">
                  <Compass className="h-3.5 w-3.5" />
                  INCOIS • Ministry of Earth Sciences
                </span>
                <span className="text-xs font-semibold text-zinc-400">Govt. of India</span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
                Coastal Oceanographic Research & Hazard Intelligence
              </h1>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Scientific telemetry, geospatial corroboration indices, and multi-sensor coastal hazard models.
              </p>
            </div>

            {/* Quick Export & Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={fetchAnalytics}
                disabled={refreshing}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Sync Telemetry
              </button>
              <button
                onClick={() => handleExport('csv')}
                disabled={exporting === 'csv'}
                className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-500 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV (GIS)
              </button>
              <button
                onClick={() => handleExport('json')}
                disabled={exporting === 'json'}
                className="flex items-center gap-1.5 rounded-xl border border-teal-600 px-3.5 py-2 text-xs font-semibold text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-colors"
              >
                <Database className="h-3.5 w-3.5" />
                Export JSON
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-8 lg:px-8 space-y-8">
        {/* KPI Telemetry Cards */}
        {data && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Observations */}
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Total Observations</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <Waves className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                {data.summary.total}
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Field reports across Indian territorial waters
              </p>
            </div>

            {/* Early Warning Signals */}
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-red-500">High-Risk Alerts</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-black tracking-tight text-red-600 dark:text-red-400">
                {data.summary.highRisk}
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Priority Score &ge; 0.70 (Urgent scientific triage)
              </p>
            </div>

            {/* AI Corroboration Index */}
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">AI Corroboration Rate</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400">
                  <Activity className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-black tracking-tight text-teal-600 dark:text-teal-400">
                {data.summary.corroborationRate}%
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {data.summary.socialVerifiedCount} confirmed via social intelligence
              </p>
            </div>

            {/* Basin Distribution */}
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-500">Coastal Basin Balance</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
                  <Layers className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-black text-zinc-900 dark:text-zinc-50">{data.summary.arabianSeaCount}</span>
                <span className="text-xs text-zinc-400">Arabian Sea</span>
                <span className="text-zinc-300">|</span>
                <span className="text-2xl font-black text-teal-600 dark:text-teal-400">{data.summary.bayOfBengalCount}</span>
                <span className="text-xs text-zinc-400">Bay of Bengal</span>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                West vs. East maritime classification
              </p>
            </div>
          </div>
        )}

        {/* Analytical Research Charts Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Chart 1: Hazard Distribution & Severity Profile */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">Hazard Frequency & Average Severity</h3>
                <p className="text-xs text-zinc-500">Breakdown of coastal incidents by phenomenon type</p>
              </div>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.byType || []} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="hazardType" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      color: '#fafafa',
                      borderRadius: '0.75rem',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="count" name="Observations" fill="#0d9488" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="avgSeverity" name="Avg Severity (1-5)" fill="#f97316" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Incident Velocity & Priority Timeline */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">Temporal Incident Velocity</h3>
                <p className="text-xs text-zinc-500">Chronological trend of hazard alerts and average priority index</p>
              </div>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.recentTrend || []} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      color: '#fafafa',
                      borderRadius: '0.75rem',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                  <Area type="monotone" dataKey="count" name="Incidents" stroke="#0284c7" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCount)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Basin Distribution Donut */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">Indian Ocean Basin Distribution</h3>
                <p className="text-xs text-zinc-500">Arabian Sea (West Coast) vs. Bay of Bengal (East Coast)</p>
              </div>
            </div>
            <div className="h-[280px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={basinPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ percent }: { percent?: number }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
                  >
                    {basinPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={BASIN_COLORS[index % BASIN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      color: '#fafafa',
                      borderRadius: '0.75rem',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Severity Histogram */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">Severity Profile Histogram</h3>
                <p className="text-xs text-zinc-500">Distribution of report severity across scale 1 to 5</p>
              </div>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.severityDist || []} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="severity" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      color: '#fafafa',
                      borderRadius: '0.75rem',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="count" name="Observation Count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Scientific Data Explorer & Telemetry Feed */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden">
          {/* Table Controls */}
          <div className="border-b border-zinc-200 p-6 dark:border-zinc-800 space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Scientific Observation Feed</h3>
                <p className="text-xs text-zinc-500">Raw multi-sensor telemetry and field records ready for research export</p>
              </div>
              <div className="text-xs text-zinc-400">
                Displaying <span className="font-bold text-zinc-900 dark:text-zinc-100">{filteredObservations.length}</span> matching observations
              </div>
            </div>

            {/* Filter Bar */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search phenomenon or ID..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>

              {/* Hazard Filter */}
              <div>
                <select
                  value={filterHazard}
                  onChange={(e) => setFilterHazard(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <option value="All">All Hazards</option>
                  <option value="Tsunami">Tsunami</option>
                  <option value="Storm Surge">Storm Surge</option>
                  <option value="Cyclone">Cyclone</option>
                  <option value="Oil Spill">Oil Spill</option>
                  <option value="Flooding">Flooding</option>
                </select>
              </div>

              {/* Severity Filter */}
              <div>
                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <option value="All">All Severities</option>
                  <option value="3">Severity &ge; 3 (Moderate+)</option>
                  <option value="4">Severity &ge; 4 (Severe+)</option>
                  <option value="5">Severity = 5 (Critical only)</option>
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <option value="All">All Verification Statuses</option>
                  <option value="Verified">Verified</option>
                  <option value="Pending">Pending</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-zinc-600 dark:text-zinc-300">
              <thead className="bg-zinc-50 text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-6 py-3.5">Hazard Type</th>
                  <th className="px-6 py-3.5">Severity</th>
                  <th className="px-6 py-3.5">Coordinates (Lat, Lng)</th>
                  <th className="px-6 py-3.5">Priority Index</th>
                  <th className="px-6 py-3.5">AI Sentiment Score</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5 text-right">GIS Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredObservations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-zinc-400">
                      No coastal observations matching the specified research criteria.
                    </td>
                  </tr>
                ) : (
                  filteredObservations.map((obs) => {
                    const badgeColor = HAZARD_COLORS[obs.hazardType] || '#0284c7';
                    const priorityColor =
                      obs.priorityScore >= 0.7 ? 'text-red-600 dark:text-red-400' :
                      obs.priorityScore >= 0.5 ? 'text-amber-600 dark:text-amber-400' :
                      'text-emerald-600 dark:text-emerald-400';

                    return (
                      <tr key={obs.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                        <td className="px-6 py-4 font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: badgeColor }}
                          />
                          {obs.hazardType}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1 font-bold">
                            Level {obs.severity}
                            <span className="text-[10px] text-zinc-400">/ 5</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {obs.lat !== undefined && obs.lng !== undefined ? (
                            <span>{obs.lat.toFixed(4)}°N, {obs.lng.toFixed(4)}°E</span>
                          ) : (
                            'N/A'
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className={`font-mono font-bold ${priorityColor}`}>
                              {(obs.priorityScore * 100).toFixed(0)}%
                            </span>
                            <div className="h-1.5 w-12 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                              <div
                                className="h-full bg-teal-500 rounded-full"
                                style={{ width: `${obs.priorityScore * 100}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {obs.sentiment !== null ? (
                            <span className={`font-mono font-semibold ${obs.sentiment < -0.3 ? 'text-rose-500' : 'text-zinc-500'}`}>
                              {obs.sentiment.toFixed(2)}
                              {obs.isSocialVerified && (
                                <span className="ml-1.5 inline-block text-[10px] text-teal-600 font-bold">✓ Verified</span>
                              )}
                            </span>
                          ) : (
                            <span className="text-zinc-400 italic">No social data</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {obs.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-[11px] text-zinc-400">
                          {new Date(obs.createdAt).toLocaleDateString()} {new Date(obs.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href={`/reports/${obs.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400 transition-colors"
                          >
                            Inspect <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
