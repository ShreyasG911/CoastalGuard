'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { Shield, Mail, Calendar, Star, BarChart3, CheckCircle, Clock, AlertTriangle, ArrowRight, Activity } from 'lucide-react';

interface ProfileData {
  _id: string;
  name: string;
  email: string;
  role: string;
  trustScore: number;
  createdAt: string;
  reportCount: number;
  verifiedCount: number;
  resolvedCount: number;
}

interface Report {
  _id: string;
  hazardType: string;
  severity: number;
  status: string;
  priorityScore: number;
  isSocialVerified: boolean;
  createdAt: string;
  description: string;
}

const statusStyles: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  Verified: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  Resolved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  Fake: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

export default function ProfilePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      Promise.all([
        api.get('/auth/me'),
        api.get('/reports/me')
      ]).then(([profileRes, reportsRes]) => {
        setProfile(profileRes.data);
        setReports(reportsRes.data);
      }).catch(console.error).finally(() => setLoading(false));
    }
  }, [user]);

  if (isLoading || !user || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!profile) return null;

  const trustPercent = (profile.trustScore * 100).toFixed(0);
  const trustColor = profile.trustScore >= 0.7 ? 'text-emerald-600 dark:text-emerald-400' : profile.trustScore >= 0.4 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400';
  const trustBarColor = profile.trustScore >= 0.7 ? 'from-emerald-400 to-emerald-600' : profile.trustScore >= 0.4 ? 'from-amber-400 to-amber-600' : 'from-rose-400 to-rose-600';

  return (
    <div className="min-h-screen bg-zinc-50/50 pb-12 dark:bg-zinc-950/50">
      {/* Premium Gradient Banner */}
      <div className="h-48 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 sm:h-64 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/20 to-transparent"></div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Main Content Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 -mt-20 sm:-mt-24">
          
          {/* Left Column: Profile Card */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-zinc-200/80 bg-white/80 p-6 shadow-xl shadow-zinc-200/50 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-900/80 dark:shadow-none">
              <div className="flex flex-col items-center">
                {/* Overlapping Avatar */}
                <div className="relative -mt-16 mb-4 flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-blue-100 to-indigo-100 shadow-lg dark:border-zinc-900 dark:from-blue-900/50 dark:to-indigo-900/50">
                  <span className="text-4xl font-extrabold text-blue-600 dark:text-blue-400">
                    {profile.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-green-500 dark:border-zinc-900">
                    <CheckCircle className="h-3 w-3 text-white" />
                  </div>
                </div>
                
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{profile.name}</h2>
                <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  profile.role === 'Admin' 
                    ? 'bg-gradient-to-r from-purple-100 to-fuchsia-100 text-purple-700 dark:from-purple-900/30 dark:to-fuchsia-900/30 dark:text-purple-300' 
                    : 'bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 dark:from-blue-900/30 dark:to-indigo-900/30 dark:text-blue-300'
                }`}>
                  <Shield className="h-3 w-3" />
                  {profile.role}
                </span>
              </div>

              <div className="mt-8 space-y-4">
                <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800/50 dark:text-zinc-300">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm dark:bg-zinc-800">
                    <Mail className="h-4 w-4 text-zinc-400" />
                  </div>
                  <span className="font-medium">{profile.email}</span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800/50 dark:text-zinc-300">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm dark:bg-zinc-800">
                    <Calendar className="h-4 w-4 text-zinc-400" />
                  </div>
                  <span className="font-medium">Joined {new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                </div>
              </div>

              {/* Trust Score Visualizer */}
              <div className="mt-8 rounded-2xl border border-zinc-100 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950/50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-zinc-400" />
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">Trust Index</span>
                  </div>
                  <span className={`text-xl font-black tracking-tight ${trustColor}`}>{trustPercent}%</span>
                </div>
                <div className="relative h-3 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div 
                    className={`absolute inset-y-0 left-0 bg-gradient-to-r ${trustBarColor} transition-all duration-1000 ease-out`} 
                    style={{ width: `${trustPercent}%` }} 
                  />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Your trust score dynamically adjusts based on the accuracy and AI-corroboration of your hazard reports.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Stats & Reports */}
          <div className="lg:col-span-8 space-y-6 lg:mt-24">
            
            {/* Premium Stat Cards */}
            <div className="grid grid-cols-3 gap-4">
              <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white shadow-lg shadow-blue-500/20 transition-transform hover:-translate-y-1 dark:from-blue-600 dark:to-blue-800">
                <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10 blur-2xl transition-all group-hover:scale-150"></div>
                <BarChart3 className="h-6 w-6 text-blue-100 mb-4" />
                <div className="text-4xl font-black tracking-tight">{profile.reportCount}</div>
                <div className="mt-1 text-sm font-medium text-blue-100">Total Reports</div>
              </div>
              
              <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white shadow-lg shadow-emerald-500/20 transition-transform hover:-translate-y-1 dark:from-emerald-600 dark:to-emerald-800">
                <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10 blur-2xl transition-all group-hover:scale-150"></div>
                <CheckCircle className="h-6 w-6 text-emerald-100 mb-4" />
                <div className="text-4xl font-black tracking-tight">{profile.resolvedCount}</div>
                <div className="mt-1 text-sm font-medium text-emerald-100">Resolved</div>
              </div>
              
              <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-500 to-purple-600 p-6 text-white shadow-lg shadow-purple-500/20 transition-transform hover:-translate-y-1 dark:from-purple-600 dark:to-purple-800">
                <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10 blur-2xl transition-all group-hover:scale-150"></div>
                <Star className="h-6 w-6 text-purple-100 mb-4" />
                <div className="text-4xl font-black tracking-tight">{profile.verifiedCount}</div>
                <div className="mt-1 text-sm font-medium text-purple-100">AI Verified</div>
              </div>
            </div>

            {/* Report History Panel */}
            <div className="rounded-3xl border border-zinc-200/80 bg-white/80 shadow-xl shadow-zinc-200/50 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-900/80 dark:shadow-none overflow-hidden">
              <div className="flex items-center justify-between border-b border-zinc-100 bg-white/50 px-6 py-5 dark:border-zinc-800 dark:bg-zinc-900/50">
                <h3 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Recent Activity</h3>
                <Link href="/map" className="text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                  View Map &rarr;
                </Link>
              </div>
              
              {reports.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <AlertTriangle className="h-8 w-8 text-zinc-400" />
                  </div>
                  <h4 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">No reports yet</h4>
                  <p className="mt-1 text-sm text-zinc-500 max-w-sm">You haven't submitted any hazard reports. When you do, they will appear here.</p>
                  <Link href="/report" className="mt-6 rounded-full bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 transition-colors">
                    Report a Hazard
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                  {reports.map((report) => (
                    <Link 
                      key={report._id} 
                      href={`/reports/${report._id}`} 
                      className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 hover:bg-blue-50/50 transition-colors dark:hover:bg-zinc-800/30"
                    >
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                          report.severity > 3 ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-900/30 dark:bg-red-900/20 dark:text-red-400' : 'border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-900/30 dark:bg-orange-900/20 dark:text-orange-400'
                        }`}>
                          <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-base font-bold text-zinc-900 dark:text-zinc-50 truncate">{report.hazardType}</h4>
                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${statusStyles[report.status] || ''}`}>
                              {report.status}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-1">{report.description}</p>
                          <div className="mt-2 flex items-center gap-3 text-xs font-medium text-zinc-400">
                            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {new Date(report.createdAt).toLocaleDateString()}</span>
                            {report.isSocialVerified && (
                              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                <CheckCircle className="h-3.5 w-3.5" /> AI Verified
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center shrink-0 border-t border-zinc-100 pt-4 sm:border-0 sm:pt-0 dark:border-zinc-800">
                        <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">Severity</div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((level) => (
                              <div key={level} className={`h-2 w-3 rounded-sm ${level <= report.severity ? 'bg-zinc-800 dark:bg-zinc-200' : 'bg-zinc-200 dark:bg-zinc-700'}`} />
                            ))}
                          </div>
                        </div>
                        <div className="mt-2 sm:hidden flex items-center text-sm font-semibold text-blue-600">
                          View <ArrowRight className="ml-1 h-4 w-4" />
                        </div>
                      </div>
                      <div className="hidden sm:flex shrink-0 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                         <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm border border-zinc-200 text-zinc-400 dark:bg-zinc-800 dark:border-zinc-700">
                           <ArrowRight className="h-4 w-4" />
                         </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            
          </div>
        </div>
      </div>
    </div>
  );
}

