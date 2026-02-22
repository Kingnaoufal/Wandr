const mongoose = require('mongoose');

const reviewStopSchema = new mongoose.Schema({
  order: { type: Number, required: true },
  city: { type: String, required: true },
  country: { type: String, required: true },
  visitedFrom: { type: Date },
  visitedTo: { type: Date },
  description: { type: String },
  highlights: [{ type: String }],
  tips: { type: String },

  accommodation: {
    type: { type: String, enum: ['hotel', 'hostel', 'airbnb', 'guesthouse', 'camping', 'couchsurfing', 'other'] },
    name: { type: String },
    rating: { type: Number, min: 1, max: 5 },
    pricePerNight: { type: Number },
    review: { type: String },
  },

  transport: {
    type: { type: String },
    company: { type: String },
    cost: { type: Number },
    review: { type: String },
  },

  activities: [{
    name: String,
    description: String,
    type: String,
    cost: Number,
    rating: { type: Number, min: 1, max: 5 },
    tips: String,
  }],

  mustEat: [{ name: String, cuisine: String, price: String, review: String }],
  images: [{ type: String }],
});

const experienceReviewSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  summary: { type: String, required: true, maxlength: 2000 },
  coverImages: [{ type: String }],

  // Trip meta
  travelStart: { type: Date },
  travelEnd: { type: Date },
  category: [{ type: String, enum: ['adventure', 'cultural', 'relaxation', 'gastronomy', 'sport', 'eco', 'luxury', 'backpacking', 'family'] }],
  traveledAs: { type: String, enum: ['solo', 'couple', 'friends', 'family'] },
  destinationCountries: [{ type: String }],
  languagesSpoken: [{ type: String }],

  // Budget
  totalBudget: { type: Number },
  currency: { type: String, default: 'EUR' },
  budgetRating: { type: Number, min: 1, max: 5 },

  // Diet
  dietNotes: { type: String },

  // Detailed stops
  itinerary: [reviewStopSchema],

  // Overall ratings
  overallRating: { type: Number, min: 1, max: 5, required: true },
  safetyRating: { type: Number, min: 1, max: 5 },
  valueRating: { type: Number, min: 1, max: 5 },

  // Conclusion
  wouldRecommend: { type: Boolean, default: true },
  bestFor: [{ type: String }],
  wouldAvoid: [{ type: String }],
  conclusion: { type: String, maxlength: 1000 },

  // Community
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },
  tags: [{ type: String }],

  // Stats
  viewCount: { type: Number, default: 0 },
  swipeRightCount: { type: Number, default: 0 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

experienceReviewSchema.index({ destinationCountries: 1 });
experienceReviewSchema.index({ author: 1 });
experienceReviewSchema.index({ '$**': 'text' });

module.exports = mongoose.model('ExperienceReview', experienceReviewSchema);
