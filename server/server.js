const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('./models/User');
const Report = require('./models/Report');
const { auth, adminAuth, analystAuth } = require('./middleware/auth');
require('dotenv').config();

const fs = require('fs');
const amqp = require('amqplib');
const exifr = require('exifr');

let amqpChannel = null;
async function initRabbitMQ() {
  try {
    const conn = await amqp.connect(process.env.AMQP_URL || 'amqp://localhost:5672');
    amqpChannel = await conn.createChannel();
    await amqpChannel.assertQueue('social_intelligence_tasks', { durable: true });
    console.log('Connected to RabbitMQ');
  } catch (err) {
    console.error('RabbitMQ connection failed:', err.message);
  }
}
initRabbitMQ();

const triggerSocialIntelligenceAsync = (report) => {
  if (amqpChannel) {
    amqpChannel.sendToQueue('social_intelligence_tasks', Buffer.from(JSON.stringify({
      reportId: report._id.toString(),
      location: [parseFloat(report.location.coordinates[1]), parseFloat(report.location.coordinates[0])],
      hazardKeyword: report.hazardType
    })));
  } else {
    console.error('AMQP Channel not ready');
  }
};
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use('/uploads', express.static(uploadsDir));

// DB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://mongodb:27017/coastalguard')
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.error('DB Connection Error:', err));

// Storage Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// Hazard-sign dataset is kept separate so it can be expanded without changing scoring.
const HAZARD_SIGNS = require('./data/hazardSigns');
const { scoreHazardText } = require('./utils/hazardTextMatcher');

const calculatePriority = (severity, textScore, userTrust) => {
  const safeSeverity = Math.max(1, Math.min(5, Number(severity) || 1));
  const safeTextScore = Math.max(0, Math.min(1, Number(textScore) || 0));
  const safeUserTrust = Math.max(0, Math.min(1, Number(userTrust) || 0));
  return (safeSeverity / 5) * 0.4 + safeTextScore * 0.4 + safeUserTrust * 0.2;
};

const serializeReport = (report, req) => {
  let data = report.toObject ? report.toObject() : report;
  
  if (!req || !req.user || (req.user.role !== 'Admin' && req.user.role !== 'Official')) {
    if (data.location && data.location.coordinates) {
      data.location.coordinates = [
        parseFloat(data.location.coordinates[0].toFixed(3)),
        parseFloat(data.location.coordinates[1].toFixed(3))
      ];
    }
  }

  return {
    ...data,
    voteCount: data.citizenVotes?.length || 0,
    citizenVotes: undefined
  };
};

// ─── Auth Routes ────────────────────────────────────────────────────────────

app.post('/api/auth/register', async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    const token = jwt.sign({ _id: user._id }, process.env.JWT_SECRET || 'secret');
    res.status(201).send({ user, token });
  } catch (e) {
    res.status(400).send(e);
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user || !(await user.comparePassword(req.body.password))) {
      return res.status(400).send({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ _id: user._id }, process.env.JWT_SECRET || 'secret');
    res.send({ user, token });
  } catch (e) {
    res.status(500).send();
  }
});

// GET current user profile
app.get('/api/auth/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return res.status(404).send({ error: 'User not found' });
    const reportCount = await Report.countDocuments({ user: user._id });
    const verifiedCount = await Report.countDocuments({ user: user._id, status: 'Verified' });
    const resolvedCount = await Report.countDocuments({ user: user._id, status: 'Resolved' });
    res.send({
      ...user.toObject(),
      reportCount,
      verifiedCount,
      resolvedCount
    });
  } catch (e) {
    res.status(500).send();
  }
});

// ─── Report Routes ──────────────────────────────────────────────────────────

app.post('/api/reports', auth, upload.single('photo'), async (req, res) => {
  try {
    const { hazardType, severity, description, latitude, longitude } = req.body;

    // Score hazard-specific text evidence. This remains a preliminary signal,
    // not confirmation that the reported hazard is real.
    const signs = HAZARD_SIGNS[hazardType];
    const textEvidence = scoreHazardText(description, signs);

    let effectiveTrustScore = req.user.trustScore;

    if (req.file) {
      try {
        const exifData = await exifr.parse(req.file.path, ['DateTimeOriginal']);
        if (exifData && exifData.DateTimeOriginal) {
          const photoDate = new Date(exifData.DateTimeOriginal);
          const hoursOld = (Date.now() - photoDate.getTime()) / (1000 * 60 * 60);
          if (hoursOld > 24) {
            effectiveTrustScore = 0; // Penalty for old photo
          }
        }
      } catch (err) {
        console.error('EXIF parsing failed:', err.message);
      }
    }

    const priorityScore = calculatePriority(
      parseInt(severity, 10),
      textEvidence.textScore,
      effectiveTrustScore
    );

    const report = new Report({
      user: req.user._id,
      hazardType,
      severity,
      description,
      photoUrl: req.file ? `/uploads/${req.file.filename}` : null,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      },
      priorityScore
    });

    await report.save();

    // Trigger Social Intelligence Service if Score >= 0.4
    if (priorityScore >= 0.4) {
      triggerSocialIntelligenceAsync(report);
    }

    res.status(201).send(report);
  } catch (e) {
    res.status(400).send(e);
  }
});

// GET aggregated stats for admin dashboard
app.get('/api/reports/stats', async (req, res) => {
  try {
    const total = await Report.countDocuments();
    const byStatus = await Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const byType = await Report.aggregate([
      { $group: { _id: '$hazardType', count: { $sum: 1 } } }
    ]);
    const recentTrend = await Report.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]);
    const avgPriority = await Report.aggregate([
      { $group: { _id: null, avg: { $avg: '$priorityScore' } } }
    ]);
    const socialVerifiedCount = await Report.countDocuments({ isSocialVerified: true });

    res.send({
      total,
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
      byType: byType.reduce((acc, t) => ({ ...acc, [t._id]: t.count }), {}),
      recentTrend: recentTrend.map(r => ({ date: r._id, count: r.count })),
      avgPriority: avgPriority[0]?.avg || 0,
      socialVerifiedCount
    });
  } catch (e) {
    res.status(500).send(e.message);
  }
});

// ─── INCOIS Scientist / Oceanographic Analytics Routes ────────────────────────

app.get('/api/analytics/incois', async (req, res) => {
  try {
    const total = await Report.countDocuments();
    const highRisk = await Report.countDocuments({ priorityScore: { $gte: 0.7 } });
    const socialVerifiedCount = await Report.countDocuments({ isSocialVerified: true });

    const byType = await Report.aggregate([
      { $group: { _id: '$hazardType', count: { $sum: 1 }, avgSeverity: { $avg: '$severity' }, avgPriority: { $avg: '$priorityScore' } } },
      { $sort: { count: -1 } }
    ]);

    const byStatus = await Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const severityDist = await Report.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const avgScores = await Report.aggregate([
      {
        $group: {
          _id: null,
          avgPriority: { $avg: '$priorityScore' },
          avgSentiment: { $avg: '$socialSentiment' }
        }
      }
    ]);

    const reports = await Report.find().populate('user', 'name trustScore').sort({ createdAt: -1 });

    // Basin classification for Indian coastlines:
    // Longitude < 77.5 is Arabian Sea (West Coast), >= 77.5 is Bay of Bengal (East Coast)
    let arabianSeaCount = 0;
    let bayOfBengalCount = 0;
    reports.forEach(r => {
      const lng = r.location?.coordinates?.[0];
      if (lng) {
        if (lng < 77.5) arabianSeaCount++;
        else bayOfBengalCount++;
      }
    });

    const recentTrend = await Report.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          avgPriority: { $avg: '$priorityScore' }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]);

    const correlationData = reports.map(r => ({
      id: r._id,
      hazardType: r.hazardType,
      severity: r.severity,
      priorityScore: parseFloat((r.priorityScore || 0).toFixed(2)),
      sentiment: r.socialSentiment !== undefined && r.socialSentiment !== null ? parseFloat(r.socialSentiment.toFixed(2)) : null,
      isSocialVerified: r.isSocialVerified,
      status: r.status,
      lat: r.location?.coordinates?.[1],
      lng: r.location?.coordinates?.[0],
      createdAt: r.createdAt
    }));

    res.send({
      summary: {
        total,
        highRisk,
        socialVerifiedCount,
        corroborationRate: total > 0 ? parseFloat(((socialVerifiedCount / total) * 100).toFixed(1)) : 0,
        avgPriority: avgScores[0]?.avgPriority ? parseFloat(avgScores[0].avgPriority.toFixed(2)) : 0,
        avgSentiment: avgScores[0]?.avgSentiment ? parseFloat(avgScores[0].avgSentiment.toFixed(2)) : 0,
        arabianSeaCount,
        bayOfBengalCount
      },
      byType: byType.map(t => ({ hazardType: t._id, count: t.count, avgSeverity: parseFloat(t.avgSeverity.toFixed(1)), avgPriority: parseFloat(t.avgPriority.toFixed(2)) })),
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
      severityDist: [1, 2, 3, 4, 5].map(lvl => {
        const found = severityDist.find(s => s._id === lvl);
        return { severity: `Level ${lvl}`, count: found ? found.count : 0 };
      }),
      recentTrend: recentTrend.map(r => ({ date: r._id, count: r.count, avgPriority: parseFloat(r.avgPriority.toFixed(2)) })),
      correlationData,
      recentObservations: reports.slice(0, 15)
    });
  } catch (e) {
    res.status(500).send({ error: e.message });
  }
});

// GET export research data (CSV or JSON)
app.get('/api/analytics/export', async (req, res) => {
  try {
    const { format = 'csv', hazardType, minSeverity } = req.query;
    const query = {};
    if (hazardType && hazardType !== 'All') query.hazardType = hazardType;
    if (minSeverity) query.severity = { $gte: parseInt(minSeverity) };

    const reports = await Report.find(query).populate('user', 'name trustScore').sort({ createdAt: -1 });

    if (format === 'json') {
      res.setHeader('Content-Disposition', 'attachment; filename="incois_coastal_research_data.json"');
      res.setHeader('Content-Type', 'application/json');
      return res.send(JSON.stringify(reports, null, 2));
    }

    const csvHeaders = ['Observation_ID', 'Hazard_Type', 'Severity', 'Status', 'Priority_Score', 'AI_Social_Verified', 'Sentiment_Score', 'Longitude', 'Latitude', 'Observer_Trust', 'Timestamp', 'Description'];
    const csvRows = [csvHeaders.join(',')];

    reports.forEach(r => {
      const row = [
        `"${r._id}"`,
        `"${r.hazardType || ''}"`,
        r.severity || 1,
        `"${r.status || ''}"`,
        (r.priorityScore || 0).toFixed(2),
        r.isSocialVerified ? 'TRUE' : 'FALSE',
        r.socialSentiment !== undefined && r.socialSentiment !== null ? r.socialSentiment.toFixed(3) : 'N/A',
        r.location?.coordinates?.[0] || '',
        r.location?.coordinates?.[1] || '',
        r.user?.trustScore !== undefined ? r.user.trustScore.toFixed(2) : '0.50',
        `"${new Date(r.createdAt).toISOString()}"`,
        `"${(r.description || '').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    });

    res.setHeader('Content-Disposition', 'attachment; filename="incois_coastal_research_data.csv"');
    res.setHeader('Content-Type', 'text/csv');
    res.send(csvRows.join('\n'));
  } catch (e) {
    res.status(500).send({ error: e.message });
  }
});

// GET nearby reports (geospatial)
app.get('/api/reports/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 50000 } = req.query; // radius in meters, default 50km
    if (!lat || !lng) {
      return res.status(400).send({ error: 'Latitude and longitude are required' });
    }
    const reports = await Report.find({
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseInt(radius)
        }
      }
    }).populate('user', 'name trustScore');
    res.send(reports.map(r => serializeReport(r, req)));
  } catch (e) {
    res.status(500).send(e.message);
  }
});

// GET high priority alerts in CAP JSON-LD format
app.get('/api/reports/alerts.jsonld', async (req, res) => {
  try {
    const reports = await Report.find({ priorityScore: { $gte: 0.4 }, isSocialVerified: true })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    const alerts = reports.map(r => ({
      "@context": [
        "https://schema.org",
        "https://purl.org/cap/1.2/json-ld"
      ],
      "@type": "Alert",
      "identifier": r._id.toString(),
      "sender": "CoastalGuard",
      "sent": r.createdAt.toISOString(),
      "status": "Actual",
      "msgType": "Alert",
      "scope": "Public",
      "info": {
        "category": "Env",
        "event": r.hazardType,
        "urgency": "Immediate",
        "severity": r.severity >= 4 ? "Extreme" : (r.severity >= 3 ? "Severe" : "Moderate"),
        "certainty": "Observed",
        "headline": `Verified ${r.hazardType} Alert`,
        "description": r.description,
        "area": {
          "circle": `${r.location.coordinates[1]},${r.location.coordinates[0]} 5.0`
        }
      }
    }));

    res.setHeader('Content-Type', 'application/ld+json');
    res.send(JSON.stringify(alerts, null, 2));
  } catch (e) {
    res.status(500).send({ error: e.message });
  }
});

// GET all reports
app.get('/api/reports', async (req, res) => {
  try {
    const reports = await Report.find().populate('user', 'name trustScore').sort({ createdAt: -1 });
    res.send(reports.map(r => serializeReport(r, req)));
  } catch (e) {
    res.status(500).send();
  }
});

// Toggle a citizen's vote on a report.
app.post('/api/reports/:id/vote', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Citizen') {
      return res.status(403).send({ error: 'Only citizens can vote on reports.' });
    }

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).send({ error: 'Report not found' });

    const voterId = req.user._id.toString();
    const hasVoted = report.citizenVotes.some((id) => id.toString() === voterId);
    if (hasVoted) {
      report.citizenVotes.pull(req.user._id);
    } else {
      report.citizenVotes.addToSet(req.user._id);
    }
    await report.save();

    if (report.citizenVotes.length > 10 && report.isSocialVerified === undefined) {
      triggerSocialIntelligenceAsync(report);
    }

    res.send({ voteCount: report.citizenVotes.length, userVoted: !hasVoted });
  } catch (e) {
    res.status(500).send({ error: e.message });
  }
});

// GET my reports
app.get('/api/reports/me', auth, async (req, res) => {
  try {
    const reports = await Report.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.send(reports.map(r => serializeReport(r, req)));
  } catch (e) {
    res.status(500).send();
  }
});

// Webhook for AI service to update social verification
app.post('/api/reports/:id/social-verify', async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).send();

    report.isSocialVerified = req.body.corroborated;
    report.socialSentiment = req.body.sentiment_score;
    
    if (report.socialSentiment < -0.6) {
      report.status = 'Red Alert';
    } else if (report.socialSentiment < -0.1) {
      report.priorityScore = Math.min(1.0, (report.priorityScore || 0) + 0.2);
    }
    
    await report.save();
    res.send({ success: true });
  } catch (e) {
    res.status(500).send({ error: e.message });
  }
});

// GET single report by ID
app.get('/api/reports/:id', async (req, res) => {
  try {
    const report = await Report.findById(req.params.id).populate('user', 'name trustScore');
    if (!report) return res.status(404).send({ error: 'Report not found' });
    res.send(serializeReport(report, req));
  } catch (e) {
    res.status(500).send(e.message);
  }
});

// PATCH report status (admin only)
app.patch('/api/reports/:id/status', auth, adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Verified', 'Resolved', 'Fake'].includes(status)) {
      return res.status(400).send({ error: 'Invalid status' });
    }

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).send();

    const oldStatus = report.status;
    report.status = status;
    await report.save();

    // Update User Trust Score
    if (status !== oldStatus) {
      const user = await User.findById(report.user);
      if (user) {
        if (status === 'Resolved') {
          user.trustScore = Math.min(1, user.trustScore + 0.1);
        } else if (status === 'Fake') {
          user.trustScore = Math.max(0, user.trustScore - 0.2);
        }
        await user.save();
      }
    }

    res.send(report);
  } catch (e) {
    res.status(500).send(e.message);
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
