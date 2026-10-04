const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hazardType: { type: String, required: true },
  severity: { type: Number, min: 1, max: 5, required: true },
  description: { type: String, required: true },
  photoUrl: { type: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  },
  priorityScore: { type: Number, default: 0 },
  isSocialVerified: { type: Boolean, default: false },
  socialSentiment: { type: Number },
  citizenVotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['Pending', 'Verified', 'Resolved', 'Fake'], default: 'Pending' }
}, { timestamps: true });

reportSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Report', reportSchema);
