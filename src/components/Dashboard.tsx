'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { BarChart3, CheckCircle, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import Link from 'next/link';

interface Report {
  _id: string;
  hazardType: string;
  severity: number;
  status: string;
  priorityScore: number;
  isSocialVerified: boolean;
  createdAt: string;
  photoUrl?: string;
  description: string;
}

const COLORS = ['#3b82f6', '#22c55e', '#eab308', '#ef4444', '#8b5cf6'];

const statusStyles: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  Verified: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  Resolved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  Fake: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

export default function Dashboard({ reports }: { reports: Report[] }) {
  const dataMap = reports.reduce((acc: Record<string, number>, report) => {
    acc[report.hazardType] = (acc[report.hazardType] || 0) + 1;
    return acc;
  }, {});

  const data = Object.keys(dataMap).map(key => ({
    name: key,
    value: dataMap[key]
  }));

  const total = reports.length;
  const pending = reports.filter(r => r.status === 'Pending').length;
  const verified = reports.filter(r => r.isSocialVerified).length;
  const avgPriority = total > 0
    ? (reports.reduce((sum, r) => sum + r.priorityScore, 0) / total * 100).toFixed(0)
    : 0;

  const statCards = [
    { label: 'Total Reports', value: total, icon: BarChart3, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
    { label: 'Pending', value: pending, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
    { label: 'AI Verified', value: verified, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
    { label: 'Avg Priority', value: `${avgPriority}%`, icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
  ];

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3">
        {statCards.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{stat.value}</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Pie Chart */}
      {data.length > 0 && (
        <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <h3 className="text-lg font-bold tracking-tight mb-4 text-zinc-900 dark:text-zinc-50">Hazard Distribution</h3>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={5} dataKey="value">
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Reports List */}
      <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">My Reports</h3>
        </div>
        {reports.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-sm text-zinc-400">
            No reports yet. Submit your first report!
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[300px] overflow-y-auto">
            {reports.slice(0, 10).map((report) => (
              <Link key={report._id} href={`/reports/${report._id}`} className="flex items-center gap-4 p-4 hover:bg-zinc-50 transition-colors dark:hover:bg-zinc-800/50">
                {report.photoUrl ? (
                  <img src={`http://localhost:5000${report.photoUrl}`} alt="" className="h-10 w-10 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                    <AlertTriangle className="h-5 w-5 text-zinc-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{report.hazardType}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyles[report.status] || ''}`}>
                      {report.status}
                    </span>
                    {report.isSocialVerified && (
                      <span className="text-[10px] font-bold text-blue-600">✓ AI</span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{report.description}</p>
                </div>
                <span className="text-xs text-zinc-400 shrink-0">
                  {new Date(report.createdAt).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
