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

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// DB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://mongodb:27017/coastalguard')
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.error('DB Connection Error:', err));

// Storage Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'server/uploads/'),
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
        const aiResponse = await axios.post('http://ai-service:5001/analyze', {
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

app.get('/api/reports', async (req, res) => {
  try {
    const reports = await Report.find().populate('user', 'name trustScore');
    res.send(reports);
  } catch (e) {
    res.status(500).send();
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
