const mongoose = require('mongoose');
const User = require('./models/User');
const Report = require('./models/Report');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/coastalguard')
  .then(async () => {
    console.log('MongoDB Connected');

    // Upsert admin — always reset password to ensure demo credentials work
    const admin = await User.findOne({ email: 'admin@coastalguard.com' });
    if (admin) {
      admin.password = 'password123';
      admin.name = 'System Admin';
      admin.role = 'Admin';
      admin.trustScore = 1.0;
      await admin.save();
      console.log('Admin account password reset to "password123"');
    } else {
      const newAdmin = new User({
        name: 'System Admin',
        email: 'admin@coastalguard.com',
        password: 'password123',
        role: 'Admin',
        trustScore: 1.0
      });
      await newAdmin.save();
      console.log('Admin account created');
    }

    // Upsert citizen
    let citizen = await User.findOne({ email: 'citizen@coastalguard.com' });
    if (citizen) {
      citizen.password = 'password123';
      citizen.name = 'Demo Citizen';
      citizen.role = 'Citizen';
      citizen.trustScore = 0.8;
      await citizen.save();
      console.log('Citizen account password reset to "password123"');
    } else {
      citizen = new User({
        name: 'Demo Citizen',
        email: 'citizen@coastalguard.com',
        password: 'password123',
        role: 'Citizen',
        trustScore: 0.8
      });
      await citizen.save();
      console.log('Citizen account created');
    }

    // Upsert INCOIS Analyst / Scientist
    let analyst = await User.findOne({ email: 'analyst@incois.gov.in' });
    if (analyst) {
      analyst.password = 'password123';
      analyst.name = 'Dr. Sharma (INCOIS Scientist)';
      analyst.role = 'Analyst';
      analyst.trustScore = 1.0;
      await analyst.save();
      console.log('INCOIS Scientist account password reset to "password123"');
    } else {
      analyst = new User({
        name: 'Dr. Sharma (INCOIS Scientist)',
        email: 'analyst@incois.gov.in',
        password: 'password123',
        role: 'Analyst',
        trustScore: 1.0
      });
      await analyst.save();
      console.log('INCOIS Scientist account created');
    }

    // Seed sample coastal research dataset if few reports exist
    const reportCount = await Report.countDocuments();
    if (reportCount < 6) {
      const sampleReports = [
        {
          user: citizen._id,
          hazardType: 'Tsunami',
          severity: 5,
          description: 'Sudden water receding rapidly along shoreline after loud roar heard near coastal station.',
          location: { type: 'Point', coordinates: [72.8258, 19.0988] }, // Mumbai (West Coast)
          priorityScore: 0.96,
          isSocialVerified: true,
          socialSentiment: -0.62,
          status: 'Verified',
          createdAt: new Date(Date.now() - 3600000 * 6)
        },
        {
          user: citizen._id,
          hazardType: 'Cyclone',
          severity: 4,
          description: 'Extreme wind and heavy rain intensifying, storm eye tracked 120km offshore.',
          location: { type: 'Point', coordinates: [80.2824, 13.0499] }, // Chennai (East Coast)
          priorityScore: 0.88,
          isSocialVerified: true,
          socialSentiment: -0.55,
          status: 'Verified',
          createdAt: new Date(Date.now() - 3600000 * 18)
        },
        {
          user: citizen._id,
          hazardType: 'Storm Surge',
          severity: 4,
          description: 'Severe high tide and rising water breaching sea walls along coastal highway.',
          location: { type: 'Point', coordinates: [83.3235, 17.7126] }, // Visakhapatnam (East Coast)
          priorityScore: 0.82,
          isSocialVerified: true,
          socialSentiment: -0.48,
          status: 'Verified',
          createdAt: new Date(Date.now() - 3600000 * 30)
        },
        {
          user: citizen._id,
          hazardType: 'Oil Spill',
          severity: 3,
          description: 'Dark slick and rainbow sheen observed drifting from maritime tanker channel, smell of oil.',
          location: { type: 'Point', coordinates: [76.2238, 9.9674] }, // Kochi (West Coast)
          priorityScore: 0.74,
          isSocialVerified: true,
          socialSentiment: -0.41,
          status: 'Pending',
          createdAt: new Date(Date.now() - 3600000 * 48)
        },
        {
          user: citizen._id,
          hazardType: 'Flooding',
          severity: 3,
          description: 'Submerged roads and overflowing coastal canal with waterlogged settlements.',
          location: { type: 'Point', coordinates: [85.8312, 19.8135] }, // Puri (East Coast)
          priorityScore: 0.68,
          isSocialVerified: false,
          socialSentiment: -0.22,
          status: 'Resolved',
          createdAt: new Date(Date.now() - 3600000 * 60)
        },
        {
          user: citizen._id,
          hazardType: 'Flooding',
          severity: 2,
          description: 'Mild rising water during high spring tide overflowing beach promenade.',
          location: { type: 'Point', coordinates: [73.8080, 15.4800] }, // Goa (West Coast)
          priorityScore: 0.44,
          isSocialVerified: false,
          socialSentiment: -0.05,
          status: 'Resolved',
          createdAt: new Date(Date.now() - 3600000 * 80)
        },
        {
          user: citizen._id,
          hazardType: 'Storm Surge',
          severity: 5,
          description: 'High tide and extreme surging water inundated port jetties during deep depression.',
          location: { type: 'Point', coordinates: [86.6083, 20.3164] }, // Paradip (East Coast)
          priorityScore: 0.92,
          isSocialVerified: true,
          socialSentiment: -0.71,
          status: 'Verified',
          createdAt: new Date(Date.now() - 3600000 * 100)
        }
      ];

      await Report.insertMany(sampleReports);
      console.log('Seeded sample coastal hazard observations for INCOIS research.');
    }

    console.log('\n✅ Demo accounts ready:');
    console.log('  Admin:     admin@coastalguard.com / password123');
    console.log('  Citizen:   citizen@coastalguard.com / password123');
    console.log('  Scientist: analyst@incois.gov.in / password123');

    mongoose.disconnect();
  })
  .catch(err => {
    console.error('DB Connection Error:', err);
    process.exit(1);
  });
