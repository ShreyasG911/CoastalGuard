import type { AxiosAdapter, AxiosResponse } from 'axios';
import { AxiosHeaders } from 'axios';

type DemoUser = { _id: string; name: string; email: string; role: string; trustScore: number };
type DemoReport = {
  _id: string; user: DemoUser; hazardType: string; severity: number; description: string;
  location: { type: 'Point'; coordinates: [number, number] }; priorityScore: number;
  isSocialVerified: boolean; socialSentiment: number; status: string; createdAt: string;
  citizenVotes: string[]; voteCount: number;
};

const demoCitizen: DemoUser = { _id: 'demo-citizen', name: 'Demo Citizen', email: 'citizen@coastalguard.com', role: 'Citizen', trustScore: 0.8 };
const demoReports: DemoReport[] = [
  { _id: 'CG-1001', user: demoCitizen, hazardType: 'Tsunami', severity: 5, description: 'Sudden water receding rapidly along shoreline after loud roar heard near coastal station.', location: { type: 'Point', coordinates: [72.8258, 19.0988] }, priorityScore: 0.96, isSocialVerified: true, socialSentiment: -0.62, status: 'Verified', createdAt: new Date(Date.now() - 6 * 3600000).toISOString(), citizenVotes: [], voteCount: 14 },
  { _id: 'CG-1002', user: demoCitizen, hazardType: 'Cyclone', severity: 4, description: 'Extreme wind and heavy rain intensifying, storm eye tracked offshore.', location: { type: 'Point', coordinates: [80.2824, 13.0499] }, priorityScore: 0.88, isSocialVerified: true, socialSentiment: -0.55, status: 'Verified', createdAt: new Date(Date.now() - 18 * 3600000).toISOString(), citizenVotes: [], voteCount: 11 },
  { _id: 'CG-1003', user: demoCitizen, hazardType: 'Storm Surge', severity: 4, description: 'Severe high tide and rising water breaching sea walls along coastal highway.', location: { type: 'Point', coordinates: [83.3235, 17.7126] }, priorityScore: 0.82, isSocialVerified: true, socialSentiment: -0.48, status: 'Verified', createdAt: new Date(Date.now() - 30 * 3600000).toISOString(), citizenVotes: [], voteCount: 8 },
  { _id: 'CG-1004', user: demoCitizen, hazardType: 'Oil Spill', severity: 3, description: 'Dark slick and rainbow sheen observed drifting from maritime tanker channel.', location: { type: 'Point', coordinates: [76.2238, 9.9674] }, priorityScore: 0.74, isSocialVerified: true, socialSentiment: -0.41, status: 'Pending', createdAt: new Date(Date.now() - 48 * 3600000).toISOString(), citizenVotes: [], voteCount: 5 },
  { _id: 'CG-1005', user: demoCitizen, hazardType: 'Flooding', severity: 3, description: 'Submerged roads and overflowing coastal canal with waterlogged settlements.', location: { type: 'Point', coordinates: [85.8312, 19.8135] }, priorityScore: 0.68, isSocialVerified: false, socialSentiment: -0.22, status: 'Resolved', createdAt: new Date(Date.now() - 60 * 3600000).toISOString(), citizenVotes: [], voteCount: 3 },
  { _id: 'CG-1006', user: demoCitizen, hazardType: 'Flooding', severity: 2, description: 'Rising water during high spring tide overflowing beach promenade.', location: { type: 'Point', coordinates: [73.808, 15.48] }, priorityScore: 0.44, isSocialVerified: false, socialSentiment: -0.05, status: 'Resolved', createdAt: new Date(Date.now() - 80 * 3600000).toISOString(), citizenVotes: [], voteCount: 2 },
  { _id: 'CG-1007', user: demoCitizen, hazardType: 'Storm Surge', severity: 5, description: 'High tide and extreme surging water inundated port jetties.', location: { type: 'Point', coordinates: [86.6083, 20.3164] }, priorityScore: 0.92, isSocialVerified: true, socialSentiment: -0.71, status: 'Verified', createdAt: new Date(Date.now() - 100 * 3600000).toISOString(), citizenVotes: [], voteCount: 17 },
];

const stats = () => ({
  total: demoReports.length,
  byStatus: demoReports.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {} as Record<string, number>),
  byType: demoReports.reduce((a, r) => ({ ...a, [r.hazardType]: (a[r.hazardType] || 0) + 1 }), {} as Record<string, number>),
  recentTrend: demoReports.slice().reverse().map(r => ({ date: r.createdAt.slice(0, 10), count: 1 })),
  avgPriority: demoReports.reduce((s, r) => s + r.priorityScore, 0) / demoReports.length,
  socialVerifiedCount: demoReports.filter(r => r.isSocialVerified).length,
});

const analytics = () => {
  const s = stats();
  const byType = Object.entries(s.byType).map(([hazardType, count]) => {
    const rows = demoReports.filter(r => r.hazardType === hazardType);
    return { hazardType, count, avgSeverity: rows.reduce((n, r) => n + r.severity, 0) / rows.length, avgPriority: rows.reduce((n, r) => n + r.priorityScore, 0) / rows.length };
  });
  return {
    summary: {
      total: s.total, highRisk: demoReports.filter(r => r.priorityScore >= 0.7).length,
      socialVerifiedCount: s.socialVerifiedCount, corroborationRate: Number((s.socialVerifiedCount / s.total * 100).toFixed(1)),
      avgPriority: Number(s.avgPriority.toFixed(2)),
      avgSentiment: Number((demoReports.reduce((n, r) => n + r.socialSentiment, 0) / s.total).toFixed(2)),
      arabianSeaCount: demoReports.filter(r => r.location.coordinates[0] < 77.5).length,
      bayOfBengalCount: demoReports.filter(r => r.location.coordinates[0] >= 77.5).length,
    },
    byType, byStatus: s.byStatus,
    severityDist: [1,2,3,4,5].map(n => ({ severity: `Level ${n}`, count: demoReports.filter(r => r.severity === n).length })),
    recentTrend: s.recentTrend.map(r => ({ ...r, avgPriority: 0.72 })),
    correlationData: demoReports.map(r => ({ id: r._id, hazardType: r.hazardType, severity: r.severity, priorityScore: r.priorityScore, sentiment: r.socialSentiment, isSocialVerified: r.isSocialVerified, status: r.status, lat: r.location.coordinates[1], lng: r.location.coordinates[0], createdAt: r.createdAt })),
    recentObservations: demoReports.slice().sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,15),
  };
};

export const demoApiAdapter: AxiosAdapter = async (config) => {
  const method = (config.method || 'get').toLowerCase();
  const path = (config.url || '').replace(/^.*\/api/, '').split('?')[0];
  let data: any = {};
  let status = 200;

  if (path === '/reports' && method === 'get') data = demoReports;
  else if (path === '/reports/me' && method === 'get') data = demoReports;
  else if (path === '/reports/stats' && method === 'get') data = stats();
  else if (path === '/analytics/incois' && method === 'get') data = analytics();
  else if (path === '/auth/me' && method === 'get') data = { ...demoCitizen, createdAt: new Date().toISOString(), reportCount: demoReports.length, verifiedCount: 4, resolvedCount: 2 };
  else if (path === '/reports/nearby' && method === 'get') data = demoReports;
  else if (path === '/reports' && method === 'post') {
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : (config.data || {});
    const report: DemoReport = { _id: `CG-${Date.now()}`, user: demoCitizen, hazardType: (body instanceof FormData ? String(body.get('hazardType') || 'Flooding') : body.hazardType) || 'Flooding', severity: Number((body instanceof FormData ? body.get('severity') : body.severity) || 3), description: String((body instanceof FormData ? body.get('description') : body.description) || 'Demo report submitted.'), location: { type: 'Point', coordinates: [Number((body instanceof FormData ? body.get('longitude') : body.longitude) || 72.8), Number((body instanceof FormData ? body.get('latitude') : body.latitude) || 19.1)] }, priorityScore: 0.6, isSocialVerified: false, socialSentiment: 0, status: 'Pending', createdAt: new Date().toISOString(), citizenVotes: [], voteCount: 0 };
    demoReports.unshift(report); data = report; status = 201;
  } else if (/^\/reports\/[^/]+\/vote$/.test(path) && method === 'post') {
    const id = path.split('/')[2]; const report = demoReports.find(r => r._id === id);
    if (report) report.voteCount += 1;
    data = { voteCount: report?.voteCount || 0, userVoted: true };
  } else if (/^\/reports\/[^/]+\/status$/.test(path) && method === 'patch') {
    const id = path.split('/')[2]; const report = demoReports.find(r => r._id === id);
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : (config.data || {});
    if (report) report.status = body.status || report.status;
    data = report || {};
  } else if (path.startsWith('/reports/')) {
    data = demoReports.find(r => r._id === path.split('/')[2]) || {};
  } else {
    data = { success: true, demo: true };
  }

  const response: AxiosResponse = { data, status, statusText: 'OK', headers: new AxiosHeaders(), config };
  return response;
};
