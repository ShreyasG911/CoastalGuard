'use client';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';

// Fix for default marker icons in Leaflet
const icon = L.icon({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Report {
  _id: string;
  hazardType: string;
  severity: number;
  location: {
    coordinates: [number, number];
  };
  priorityScore: number;
  isSocialVerified: boolean;
}

const getMarkerColor = (report: Report) => {
  if (report.priorityScore > 0.7 && report.isSocialVerified) return 'red';
  if (report.priorityScore > 0.5) return 'orange';
  return 'green';
};

export default function Map({ reports }: { reports: Report[] }) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return <div className="h-[500px] w-full bg-zinc-100 flex items-center justify-center">Loading Map...</div>;

  return (
    <MapContainer 
      center={[0, 0]} 
      zoom={2} 
      className="h-[500px] w-full rounded-xl shadow-inner border border-zinc-200"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {reports.map((report) => (
        <Marker 
          key={report._id} 
          position={[report.location.coordinates[1], report.location.coordinates[0]]}
          icon={icon}
        >
          <Popup>
            <div className="p-2">
              <h3 className="font-bold text-lg">{report.hazardType}</h3>
              <p className="text-sm">Severity: {report.severity}/5</p>
              <p className="text-sm font-semibold" style={{ color: getMarkerColor(report) }}>
                Priority: {(report.priorityScore * 100).toFixed(0)}%
              </p>
              {report.isSocialVerified && (
                <p className="text-xs text-blue-600 font-bold mt-1">✓ Socially Verified</p>
              )}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
