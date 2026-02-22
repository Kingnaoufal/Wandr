const mongoose = require('mongoose');

const communitySchema = new mongoose.Schema({
  type: { type: String, enum: ['proposal', 'review'], required: true },
  refId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'refModel' },
  refModel: { type: String, enum: ['TravelProposal', 'ExperienceReview'], required: true },

  name: { type: String, required: true },
  description: { type: String },
  coverImage: { type: String },

  members: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['creator', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
  }],

  isPrivate: { type: Boolean, default: false },
  maxMembers: { type: Number, default: 0 }, // 0 = unlimited
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

communitySchema.index({ refId: 1 });

module.exports = mongoose.model('Community', communitySchema);
