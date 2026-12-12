'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, MapPin, AlertTriangle, Clock, User, Zap, Shield, BarChart3 } from 'lucide-react';

const MapComponent = dynamic(() => import('@/components/Map'), { ssr: false });

interface ReportDetail {
  _id: string;
  hazardType: string;
  severity: number;
  description: string;
  status: string;
  priorityScore: number;
  isSocialVerified: boolean;
  socialSentiment?: number;
  photoUrl?: string;
  createdAt: string;
  updatedAt: string;
  location: {
    type: string;
    coordinates: [number, number];
  };
  user?: {
    name: string;
    trustScore: number;
  };
}

const statusStyles: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  Verified: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  Resolved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  Fake: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const severityLabels = ['', 'Minor', 'Low', 'Moderate', 'High', 'Critical'];
const severityColors = ['', 'text-green-600', 'text-lime-600', 'text-yellow-600', 'text-orange-600', 'text-red-600'];

export default function ReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.id) {
      api.get(`/reports/${params.id}`)
        .then(res => setReport(res.data))
        .catch(() => router.push('/map'))
        .finally(() => setLoading(false));
    }
  }, [params.id, router]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!report) return null;

  const priorityPercent = (report.priorityScore * 100).toFixed(0);
  const priorityColor = report.priorityScore > 0.7 ? 'text-red-600' : report.priorityScore > 0.5 ? 'text-orange-600' : 'text-green-600';
  const priorityBarColor = report.priorityScore > 0.7 ? 'bg-red-500' : report.priorityScore > 0.5 ? 'bg-orange-500' : 'bg-green-500';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8">
      {/* Back button */}
      <Link href="/map" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-blue-600 transition-colors dark:text-zinc-400">
        <ArrowLeft className="h-4 w-4" /> Back to Map
      </Link>

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">{report.hazardType}</h1>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[report.status] || ''}`}>
              {report.status}
            </span>
            {report.isSocialVerified && (
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                ✓ AI Verified
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-zinc-500 dark:text-zinc-400">
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {new Date(report.createdAt).toLocaleString()}</span>
            {report.user && (
              <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" /> {report.user.name}</span>
            )}
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {report.location.coordinates[1].toFixed(4)}, {report.location.coordinates[0].toFixed(4)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Photo */}
          {report.photoUrl && (
            <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-700">
              <img
                src={`http://localhost:5000${report.photoUrl}`}
                alt={report.hazardType}
                className="w-full max-h-[400px] object-cover"
              />
            </div>
          )}

          {/* Description */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-3">Description</h3>
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{report.description}</p>
          </div>

          {/* Map Snippet */}
          <div className="rounded-2xl border border-zinc-200 overflow-hidden dark:border-zinc-800">
            <MapComponent reports={[report]} />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Severity */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-5 w-5 text-zinc-400" />
              <h3 className="font-bold text-zinc-900 dark:text-zinc-50">Severity</h3>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-3xl font-bold ${severityColors[report.severity]}`}>{report.severity}/5</span>
              <span className={`text-sm font-medium ${severityColors[report.severity]}`}>{severityLabels[report.severity]}</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-700">
              <div className={`h-2 rounded-full ${severityColors[report.severity].replace('text-', 'bg-')}`} style={{ width: `${report.severity * 20}%` }} />
            </div>
          </div>

          {/* Priority Score */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="h-5 w-5 text-zinc-400" />
              <h3 className="font-bold text-zinc-900 dark:text-zinc-50">Priority Score</h3>
            </div>
            <div className={`text-3xl font-bold ${priorityColor}`}>{priorityPercent}%</div>
            <div className="mt-2 h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-700">
              <div className={`h-2 rounded-full ${priorityBarColor}`} style={{ width: `${priorityPercent}%` }} />
            </div>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Calculated from: Severity (40%) + Text Match (40%) + User Trust (20%)
            </p>
          </div>

          {/* AI Verification */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="h-5 w-5 text-zinc-400" />
              <h3 className="font-bold text-zinc-900 dark:text-zinc-50">AI Social Intelligence</h3>
            </div>
            {report.isSocialVerified ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-green-600">
                  <Shield className="h-5 w-5" />
                  <span className="font-semibold">Corroborated</span>
                </div>
                {report.socialSentiment !== undefined && (
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">
                    Sentiment Score: <span className="font-bold">{report.socialSentiment.toFixed(3)}</span>
                  </div>
                )}
                <p className="text-xs text-zinc-500">Social media analysis confirmed this hazard report.</p>
              </div>
            ) : (report.priorityScore >= 0.4 || (report.citizenVotes && report.citizenVotes.length > 10)) ? (
              <div className="text-sm text-zinc-500 dark:text-zinc-400">
                Analysis ran but did not find corroborating evidence on social media.
              </div>
            ) : (
              <div className="text-sm text-zinc-500 dark:text-zinc-400">
                Priority below threshold. AI analysis not triggered (requires &gt;=40% or &gt;10 votes).
              </div>
            )}
          </div>

          {/* Reporter */}
          {report.user && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 mb-3">
                <User className="h-5 w-5 text-zinc-400" />
                <h3 className="font-bold text-zinc-900 dark:text-zinc-50">Reporter</h3>
              </div>
              <div className="text-sm text-zinc-700 dark:text-zinc-300 font-medium">{report.user.name}</div>
              <div className="mt-1 text-xs text-zinc-500">Trust Score: {(report.user.trustScore * 100).toFixed(0)}%</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
