'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import api from '@/lib/api';
import { MapPin, Filter, Locate, X, ThumbsUp, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth-context';

const MapComponent = dynamic(() => import('@/components/Map'), { ssr: false });

const HAZARD_TYPES = ['All', 'Tsunami', 'Storm Surge', 'Oil Spill', 'Cyclone', 'Flooding'];
const STATUSES = ['All', 'Pending', 'Verified', 'Resolved', 'Fake'];
const REPORTS_PER_PAGE = 10;

export default function MapPage() {
  const [allReports, setAllReports] = useState<any[]>([]);
  const [filteredReports, setFilteredReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [minimumSeverity, setMinimumSeverity] = useState(1);
  const [locationQuery, setLocationQuery] = useState('');
  const [reportPage, setReportPage] = useState(1);
  const [nearbyMode, setNearbyMode] = useState(false);
  const [nearbyRadius, setNearbyRadius] = useState(50);
  const [votingId, setVotingId] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports');
      setAllReports(res.data);
      setFilteredReports(res.data);
    } catch (err) {
      console.error('Failed to fetch reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setFilteredReports(allReports.filter(report => (
      (filterType === 'All' || report.hazardType === filterType) &&
      (filterStatus === 'All' || report.status === filterStatus) &&
      report.severity >= minimumSeverity &&
      (!locationQuery.trim() || `${report.location.coordinates[1]}, ${report.location.coordinates[0]}`.includes(locationQuery.trim()))
    )));
    setReportPage(1);
  }, [filterType, filterStatus, minimumSeverity, locationQuery, allReports]);

  const searchNearby = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await api.get('/reports/nearby', {
            params: { lat: pos.coords.latitude, lng: pos.coords.longitude, radius: nearbyRadius * 1000 }
          });
          setFilteredReports(res.data);
          setNearbyMode(true);
          toast.success(`Found ${res.data.length} reports within ${nearbyRadius}km`);
        } catch {
          toast.error('Failed to search nearby');
        }
      },
      () => toast.error('Unable to get your location')
    );
  };

  const clearNearby = () => {
    setNearbyMode(false);
    setFilteredReports(allReports.filter(report => (
      (filterType === 'All' || report.hazardType === filterType) &&
      (filterStatus === 'All' || report.status === filterStatus) &&
      report.severity >= minimumSeverity &&
      (!locationQuery.trim() || `${report.location.coordinates[1]}, ${report.location.coordinates[0]}`.includes(locationQuery.trim()))
    )));
    setReportPage(1);
  };

  const voteForReport = async (reportId: string) => {
    if (!user) {
      toast.error('Sign in as a citizen to vote on reports');
      return;
    }
    if (user.role !== 'Citizen') {
      toast.error('Only citizen accounts can vote on reports');
      return;
    }

    setVotingId(reportId);
    try {
      const res = await api.post(`/reports/${reportId}/vote`);
      setAllReports(reports => reports.map(report => report._id === reportId
        ? { ...report, voteCount: res.data.voteCount, userVoted: res.data.userVoted }
        : report));
      toast.success(res.data.userVoted ? 'Vote added' : 'Vote removed');
    } catch {
      toast.error('Unable to update your vote');
    } finally {
      setVotingId(null);
    }
  };

  const statusCounts = {
    total: filteredReports.length,
    verified: filteredReports.filter(r => r.isSocialVerified).length,
    high: filteredReports.filter(r => r.priorityScore > 0.7).length,
  };
  const totalReportPages = Math.max(1, Math.ceil(filteredReports.length / REPORTS_PER_PAGE));
  const visibleReports = filteredReports.slice(
    (reportPage - 1) * REPORTS_PER_PAGE,
    reportPage * REPORTS_PER_PAGE
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Live Hazard Map</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">
            Real-time view of all reported coastal hazards
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Stats badges */}
          <span className="flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            <MapPin className="h-3.5 w-3.5" /> {statusCounts.total} Reports
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
            ✓ {statusCounts.verified} Verified
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-400">
            ⚠ {statusCounts.high} High Priority
          </span>
        </div>
      </div>

      {/* Filters Row */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-zinc-400" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {HAZARD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="flex min-w-[240px] flex-1 items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            placeholder="Search latitude, longitude"
            aria-label="Search reports by location coordinates"
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          />
          {locationQuery && (
            <button
              onClick={() => setLocationQuery('')}
              aria-label="Clear location search"
              className="-ml-10 mr-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-500 dark:text-zinc-400">Status:</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-500 dark:text-zinc-400">Min severity:</label>
          <select
            value={minimumSeverity}
            onChange={(e) => setMinimumSeverity(Number(e.target.value))}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {[1, 2, 3, 4, 5].map(level => <option key={level} value={level}>{level}+</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-500 dark:text-zinc-400">Radius:</label>
          <select
            value={nearbyRadius}
            onChange={(e) => setNearbyRadius(Number(e.target.value))}
            className="rounded-lg border border-zinc-200 bg-white px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {[10, 25, 50, 100, 200].map(r => (
              <option key={r} value={r}>{r} km</option>
            ))}
          </select>
          <button
            onClick={searchNearby}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
          >
            <Locate className="h-4 w-4" /> Nearby
          </button>
        </div>

        {nearbyMode && (
          <button
            onClick={clearNearby}
            className="flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <X className="h-3.5 w-3.5" /> Clear nearby filter
          </button>
        )}
      </div>

      {/* Map */}
      {loading ? (
        <div className="flex h-[500px] items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <MapComponent reports={filteredReports} />
      )}

      <section className="mt-6 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 p-4 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Reports in this view</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Select a report to inspect it or vote as a citizen.</p>
          </div>
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{filteredReports.length} shown</span>
        </div>
        {filteredReports.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500">No reports match the selected filters.</div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {visibleReports.map(report => (
              <article key={report._id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">{report.hazardType}</h3>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{report.status}</span>
                    <span className="text-xs text-zinc-500">Severity {report.severity}/5</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{report.description}</p>
                  <p className="mt-2 text-xs text-zinc-400">
                    {report.location.coordinates[1].toFixed(4)}, {report.location.coordinates[0].toFixed(4)} · {new Date(report.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => voteForReport(report._id)}
                    disabled={votingId === report._id}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${report.userVoted ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-300' : 'border-zinc-200 text-zinc-600 hover:border-blue-300 hover:text-blue-600 dark:border-zinc-700 dark:text-zinc-300'}`}
                  >
                    <ThumbsUp className="h-4 w-4" /> {report.voteCount || 0}
                  </button>
                  <a href={`/reports/${report._id}`} className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-500">
                    Details <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
        {filteredReports.length > REPORTS_PER_PAGE && (
          <div className="flex items-center justify-between border-t border-zinc-100 p-4 dark:border-zinc-800">
            <button
              onClick={() => setReportPage(page => Math.max(1, page - 1))}
              disabled={reportPage === 1}
              className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300"
            >
              Previous
            </button>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Page {reportPage} of {totalReportPages}
            </span>
            <button
              onClick={() => setReportPage(page => Math.min(totalReportPages, page + 1))}
              disabled={reportPage === totalReportPages}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mr-2">Legend:</span>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-red-500" />
          <span className="text-xs text-zinc-600 dark:text-zinc-400">High Priority & AI Verified</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-orange-500" />
          <span className="text-xs text-zinc-600 dark:text-zinc-400">High Priority</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-yellow-500" />
          <span className="text-xs text-zinc-600 dark:text-zinc-400">Medium Priority</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-green-500" />
          <span className="text-xs text-zinc-600 dark:text-zinc-400">Low Priority</span>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-xs text-zinc-400">Marker size = severity level</span>
        </div>
      </div>
    </div>
  );
}
