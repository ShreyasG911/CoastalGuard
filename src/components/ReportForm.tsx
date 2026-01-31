'use client';

import { useState } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';

const HAZARD_TYPES = ['Tsunami', 'Storm Surge', 'Oil Spill', 'Cyclone', 'Flooding'];

export default function ReportForm({ onReportSubmit }: { onReportSubmit: () => void }) {
  const [hazardType, setHazardType] = useState(HAZARD_TYPES[0]);
  const [severity, setSeverity] = useState(3);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lon: position.coords.longitude
        });
        toast.success("Location captured!");
      },
      () => {
        toast.error("Unable to retrieve your location");
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) {
      toast.error("Please capture your location first");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('hazardType', hazardType);
    formData.append('severity', severity.toString());
    formData.append('description', description);
    formData.append('latitude', location.lat.toString());
    formData.append('longitude', location.lon.toString());
    if (photo) formData.append('photo', photo);

    try {
      await api.post('/reports', formData);
      toast.success("Report submitted successfully!");
      setDescription('');
      setPhoto(null);
      onReportSubmit();
    } catch (err) {
      toast.error("Failed to submit report");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
      <h2 className="text-2xl font-bold tracking-tight">Report a Hazard</h2>
      
      <div className="space-y-2">
        <label className="text-sm font-medium">Hazard Type</label>
        <select 
          value={hazardType} 
          onChange={(e) => setHazardType(e.target.value)}
          className="w-full p-2.5 rounded-lg border border-zinc-200 bg-white dark:bg-black"
        >
          {HAZARD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Severity (1-5): {severity}</label>
        <input 
          type="range" min="1" max="5" step="1"
          value={severity}
          onChange={(e) => setSeverity(parseInt(e.target.value))}
          className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Description</label>
        <textarea 
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the hazard signs..."
          className="w-full p-2.5 rounded-lg border border-zinc-200 bg-white dark:bg-black min-h-[100px]"
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Upload Photo (Optional)</label>
        <input 
          type="file" 
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files?.[0] || null)}
          className="w-full text-sm text-zinc-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
      </div>

      <div className="flex gap-3">
        <button 
          type="button"
          onClick={handleGetLocation}
          className="flex-1 py-2.5 px-4 rounded-xl border border-zinc-200 font-medium hover:bg-zinc-50 transition-colors"
        >
          {location ? "✓ Located" : "Get My Location"}
        </button>
        <button 
          type="submit"
          disabled={loading}
          className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Submit Report"}
        </button>
      </div>
    </form>
  );
}
