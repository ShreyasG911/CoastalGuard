'use client';

import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';

interface Report {
  _id: string;
  hazardType: string;
  severity: number;
  description: string;
  status: string;
  createdAt: string;
  location: {
    coordinates: [number, number];
  };
  priorityScore: number;
  isSocialVerified: boolean;
  voteCount?: number;
  user?: { name: string };
}

const getMarkerColor = (report: Report): string => {
  if (report.priorityScore > 0.7 && report.isSocialVerified) return '#ef4444'; // red
  if (report.priorityScore > 0.7) return '#f97316'; // orange
  if (report.priorityScore > 0.5) return '#eab308'; // yellow
  return '#22c55e'; // green
};

const getMarkerRadius = (severity: number): number => {
  return 6 + severity * 2; // 8 to 16
};

export default function Map({ reports }: { reports: Report[] }) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
      <div className="h-[500px] w-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center rounded-xl">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  // Calculate center from reports, or default to world view
  const center: [number, number] = reports.length > 0
    ? [
        reports.reduce((sum, r) => sum + r.location.coordinates[1], 0) / reports.length,
        reports.reduce((sum, r) => sum + r.location.coordinates[0], 0) / reports.length,
      ]
    : [20, 78]; // Default to India (coastal)

  const zoom = reports.length > 0 ? 5 : 3;

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className="h-[500px] w-full rounded-xl shadow-inner border border-zinc-200 dark:border-zinc-700"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {reports.map((report) => {
        const color = getMarkerColor(report);
        return (
          <CircleMarker
            key={report._id}
            center={[report.location.coordinates[1], report.location.coordinates[0]]}
            radius={getMarkerRadius(report.severity)}
            pathOptions={{
              color: color,
              fillColor: color,
              fillOpacity: 0.7,
              weight: 2,
            }}
          >
            <Popup>
              <div className="min-w-[200px] p-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-bold text-base">{report.hazardType}</h3>
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: color + '22', color: color }}
                  >
                    {report.status}
                  </span>
                </div>
                <p className="text-sm text-zinc-600 mb-2 line-clamp-2">{report.description}</p>
                <div className="flex flex-wrap gap-2 text-xs text-zinc-500">
                  <span>Severity: {report.severity}/5</span>
                  <span>Priority: {(report.priorityScore * 100).toFixed(0)}%</span>
                  <span>Citizen votes: {report.voteCount || 0}</span>
                </div>
                {report.isSocialVerified && (
                  <p className="text-xs text-blue-600 font-bold mt-1">✓ AI Verified</p>
                )}
                {report.user && (
                  <p className="text-xs text-zinc-400 mt-1">Reported by {report.user.name}</p>
                )}
                <p className="text-xs text-zinc-400 mt-0.5">
                  {new Date(report.createdAt).toLocaleDateString()}
                </p>
                <a
                  href={`/reports/${report._id}`}
                  className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline"
                >
                  View Details →
                </a>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
