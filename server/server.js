const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('./models/User');
const Report = require('./models/Report');
const { auth, adminAuth } = require('./middleware/auth');
require('dotenv').config();

const fs = require('fs');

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

// Hazard Signs validation
const HAZARD_SIGNS = {
  'Tsunami': ['loud roar', 'water receding', 'earthquake'],
  'Storm Surge': ['high tide', 'strong winds', 'rising water'],
  'Oil Spill': ['dark slick', 'rainbow sheen', 'smell of oil'],
  'Cyclone': ['heavy rain', 'extreme wind', 'storm eye']
};

const calculatePriority = (severity, textMatch, userTrust) => {
  return (severity / 5) * 0.4 + (textMatch ? 0.4 : 0) + userTrust * 0.2;
};

// Routes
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

app.post('/api/reports', auth, upload.single('photo'), async (req, res) => {
  try {
    const { hazardType, severity, description, latitude, longitude } = req.body;
    
    // Validate Hazard Signs
    const signs = HAZARD_SIGNS[hazardType] || [];
    const textMatch = signs.some(sign => description.toLowerCase().includes(sign));
    
    const priorityScore = calculatePriority(parseInt(severity), textMatch, req.user.trustScore);
    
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

    // Trigger Social Intelligence Service if Score > 0.7
    if (priorityScore > 0.7) {
      try {
        const aiResponse = await axios.post((process.env.AI_SERVICE_URL || 'http://localhost:5001') + '/analyze', {
          location: [parseFloat(latitude), parseFloat(longitude)],
          hazardKeyword: hazardType
        });
        
        report.isSocialVerified = aiResponse.data.corroborated;
        report.socialSentiment = aiResponse.data.sentiment_score;
        await report.save();
      } catch (err) {
        console.error('AI Service Trigger Failed:', err.message);
      }
    }

    res.status(201).send(report);
  } catch (e) {
    res.status(400).send(e);
  }
});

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
        res.send(reports);
      } catch (e) {
        res.status(500).send(e.message);
      }
    });

    app.get('/api/reports', async (req, res) => {
      try {
        const reports = await Report.find().populate('user', 'name trustScore').sort({ createdAt: -1 });
        res.send(reports);
      } catch (e) {
        res.status(500).send();
      }
    });

    app.get('/api/reports/me', auth, async (req, res) => {
      try {
        const reports = await Report.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.send(reports);
      } catch (e) {
        res.status(500).send();
      }
    });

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
