const mongoose = require('mongoose');
const User = require('./models/User');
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
      await admin.save(); // triggers pre-save bcrypt hash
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
    const citizen = await User.findOne({ email: 'citizen@coastalguard.com' });
    if (citizen) {
      citizen.password = 'password123';
      citizen.name = 'Demo Citizen';
      citizen.role = 'Citizen';
      citizen.trustScore = 0.8;
      await citizen.save();
      console.log('Citizen account password reset to "password123"');
    } else {
      const newCitizen = new User({
        name: 'Demo Citizen',
        email: 'citizen@coastalguard.com',
        password: 'password123',
        role: 'Citizen',
        trustScore: 0.8
      });
      await newCitizen.save();
      console.log('Citizen account created');
    }

    console.log('\n✅ Demo accounts ready:');
    console.log('  Admin:   admin@coastalguard.com / password123');
    console.log('  Citizen: citizen@coastalguard.com / password123');

    mongoose.disconnect();
  })
  .catch(err => {
    console.error('DB Connection Error:', err);
    process.exit(1);
  });
