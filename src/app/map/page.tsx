'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import api from '@/lib/api';
import { MapPin, Filter, Locate, X } from 'lucide-react';
import { toast } from 'sonner';

const MapComponent = dynamic(() => import('@/components/Map'), { ssr: false });

const HAZARD_TYPES = ['All', 'Tsunami', 'Storm Surge', 'Oil Spill', 'Cyclone', 'Flooding'];

export default function MapPage() {
  const [allReports, setAllReports] = useState<any[]>([]);
  const [filteredReports, setFilteredReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('All');
  const [nearbyMode, setNearbyMode] = useState(false);
  const [nearbyRadius, setNearbyRadius] = useState(50);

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
    if (filterType === 'All') {
      setFilteredReports(allReports);
    } else {
      setFilteredReports(allReports.filter(r => r.hazardType === filterType));
    }
  }, [filterType, allReports]);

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
    setFilteredReports(filterType === 'All' ? allReports : allReports.filter(r => r.hazardType === filterType));
  };

  const statusCounts = {
    total: filteredReports.length,
    verified: filteredReports.filter(r => r.isSocialVerified).length,
    high: filteredReports.filter(r => r.priorityScore > 0.7).length,
  };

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
