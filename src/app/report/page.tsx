'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import ReportForm from '@/components/ReportForm';
import Dashboard from '@/components/Dashboard';
import api from '@/lib/api';

export default function ReportPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState([]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports/me');
      setReports(res.data);
    } catch (err) {
      console.error('Failed to fetch reports', err);
    }
  };

  useEffect(() => {
    if (user) fetchReports();
  }, [user]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Report a Hazard</h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">Help protect your community by reporting coastal hazards in real time.</p>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <ReportForm onReportSubmit={fetchReports} />
        <Dashboard reports={reports} />
      </div>
    </div>
  );
}
