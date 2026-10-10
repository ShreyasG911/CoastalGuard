'use client';

import { useState } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Upload, MapPin, Send, Info } from 'lucide-react';

const HAZARD_TYPES = [
  'Tsunami',
  'Storm Surge',
  'Oil Spill',
  'Cyclone',
  'Flooding',
  'Rip Currents and Dangerous Waves',
  'Harmful Algal Bloom',
  'Maritime Accident',
  'Coastal Erosion',
  'Lightning and Marine Weather',
  'Unusual Marine Conditions',
];

const HAZARD_HINTS: Record<string, string[]> = {
  'Tsunami': ['water rapidly receding from shore', 'loud roaring sound from the ocean', 'strong earthquake felt near the coast'],
  'Storm Surge': ['sea level rising above the normal tide', 'waves overtopping coastal defenses', 'seawater flooding coastal roads'],
  'Oil Spill': ['rainbow colored film on seawater', 'dark oily slick on the ocean surface', 'oil leaking from a vessel'],
  'Cyclone': ['rapidly intensifying coastal winds', 'official cyclone warning', 'heavy rain with strong coastal winds'],
  'Flooding': ['coastal road submerged by seawater', 'seawater entering homes near the shore', 'rapidly rising water in a coastal settlement'],
  'Rip Currents and Dangerous Waves': ['narrow channel of water moving out to sea', 'foam moving steadily away from the shoreline', 'strong current pulling swimmers offshore'],
  'Harmful Algal Bloom': ['red or brown discoloration of seawater', 'thick algae scum on the water surface', 'large unexplained fish deaths near shore'],
  'Maritime Accident': ['vessel visibly sinking near the coast', 'boat capsized with people in the water', 'smoke or fire coming from a vessel'],
  'Coastal Erosion': ['new collapse along a coastal cliff', 'large section of beach washed away', 'fresh cracks in a cliff above the sea'],
  'Lightning and Marine Weather': ['lightning striking near the coastline', 'sudden severe squall over coastal water', 'official severe marine weather warning'],
  'Unusual Marine Conditions': ['large numbers of dead marine animals washing ashore', 'unusual mass stranding of marine mammals', 'sudden unusual change in seawater color'],
};

const SEVERITY_LABELS = ['', 'Minor', 'Low', 'Moderate', 'High', 'Critical'];
const SEVERITY_COLORS = ['', 'text-green-600', 'text-lime-600', 'text-yellow-600', 'text-orange-600', 'text-red-600'];

export default function ReportForm({ onReportSubmit }: { onReportSubmit: () => void }) {
  const [hazardType, setHazardType] = useState(HAZARD_TYPES[0]);
  const [severity, setSeverity] = useState(3);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lon: position.coords.longitude });
        toast.success("Location captured!");
      },
      () => toast.error("Unable to retrieve your location")
    );
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPhoto(file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setPhotoPreview(null);
    }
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
      setPhotoPreview(null);
      onReportSubmit();
    } catch (err) {
      toast.error("Failed to submit report");
    } finally {
      setLoading(false);
    }
  };

  const hints = HAZARD_HINTS[hazardType] || [];

  return (
    <form onSubmit={handleSubmit} className="space-y-5 p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
      <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Report a Hazard</h2>

      <div className="space-y-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Hazard Type</label>
        <select
          value={hazardType}
          onChange={(e) => setHazardType(e.target.value)}
          className="w-full p-2.5 rounded-lg border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
        >
          {HAZARD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        {/* Hazard hints */}
        {hints.length > 0 && (
          <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
            <Info className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Keywords to mention for better accuracy:</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {hints.map(h => (
                  <span key={h} className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-800/40 dark:text-blue-300">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Severity: <span className={`font-bold ${SEVERITY_COLORS[severity]}`}>{severity} — {SEVERITY_LABELS[severity]}</span>
        </label>
        <input
          type="range" min="1" max="5" step="1"
          value={severity}
          onChange={(e) => setSeverity(parseInt(e.target.value))}
          className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:bg-zinc-700"
        />
        <div className="flex justify-between text-xs text-zinc-400">
          <span>Minor</span><span>Low</span><span>Moderate</span><span>High</span><span>Critical</span>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the hazard signs you're observing..."
          className="w-full p-2.5 rounded-lg border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 min-h-[100px] placeholder:text-zinc-400"
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Upload Photo (Optional)</label>
        <input
          type="file"
          accept="image/*"
          onChange={handlePhotoChange}
          className="w-full text-sm text-zinc-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900/30 dark:file:text-blue-400"
        />
        {photoPreview && (
          <div className="relative mt-2">
            <img src={photoPreview} alt="Preview" className="h-32 w-auto rounded-lg object-cover border border-zinc-200 dark:border-zinc-700" />
            <button
              type="button"
              onClick={() => { setPhoto(null); setPhotoPreview(null); }}
              className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white text-xs hover:bg-red-600"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleGetLocation}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border font-medium transition-colors ${
            location
              ? 'border-green-300 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400'
              : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
          }`}
        >
          <MapPin className="h-4 w-4" />
          {location ? "✓ Location Captured" : "Get My Location"}
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {loading ? "Submitting..." : "Submit Report"}
        </button>
      </div>
    </form>
  );
}
