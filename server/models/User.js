const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8 },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  avatar: { type: String, default: '' },

  // Onboarding / profile info
  dateOfBirth: { type: Date },
  gender: { type: String, enum: ['male', 'female', 'non-binary', 'prefer_not_to_say'] },
  nationality: { type: String },
  languages: [{ type: String }],
  bio: { type: String, maxlength: 500 },

  travelPreferences: {
    styles: [{ type: String, enum: ['adventure', 'cultural', 'relaxation', 'gastronomy', 'sport', 'eco', 'luxury', 'backpacking', 'family'] }],
    budget: { type: String, enum: ['budget', 'mid-range', 'luxury'] },
    groupSize: { type: String, enum: ['solo', 'duo', 'small_group', 'large_group'] },
    transport: [{ type: String, enum: ['plane', 'train', 'car', 'bus', 'boat', 'cycling', 'walking'] }],
    diet: [{ type: String, enum: ['omnivore', 'vegetarian', 'vegan', 'halal', 'kosher', 'gluten_free', 'other'] }],
    destinations: [{ type: String }],
  },

  // Identity verification
  verification: {
    isVerified: { type: Boolean, default: false },
    idDocumentType: { type: String, enum: ['national_id', 'passport', 'driver_license'] },
    idDocumentUrl: { type: String },
    idDocumentStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    submittedAt: { type: Date },
    verifiedAt: { type: Date },
  },

  // Platform
  isAdmin: { type: Boolean, default: false },
  isOnboardingComplete: { type: Boolean, default: false },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationToken: { type: String },
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },

  // Ratings
  rating: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0 },

  // Connections
  communities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Community' }],
  swiped: [{ type: mongoose.Schema.Types.ObjectId }], // IDs of proposals/reviews already seen

  // Payments
  stripeCustomerId: { type: String },
  paypalEmail: { type: String },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.emailVerificationToken;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.stripeCustomerId;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
