const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema({
  order: { type: Number, required: true },
  city: { type: String, required: true },
  country: { type: String, required: true },
  arrivalDate: { type: Date },
  departureDate: { type: Date },
  duration: { type: String }, // e.g. "3 nights"
  description: { type: String },

  // Accommodation
  accommodation: {
    type: { type: String, enum: ['hotel', 'hostel', 'airbnb', 'guesthouse', 'camping', 'couchsurfing', 'other'] },
    name: { type: String },
    address: { type: String },
    stars: { type: Number, min: 1, max: 5 },
    pricePerNight: { type: Number },
    includes: [{ type: String }], // breakfast, breakfast+dinner, etc.
    link: { type: String },
    notes: { type: String },
  },

  // Transport to this stop
  transport: {
    type: { type: String, enum: ['plane', 'train', 'bus', 'car', 'boat', 'taxi', 'rideshare', 'cycling', 'walking', 'other'] },
    company: { type: String },
    departurePoint: { type: String },
    arrivalPoint: { type: String },
    departureTime: { type: String },
    arrivalTime: { type: String },
    duration: { type: String },
    estimatedCost: { type: Number },
    notes: { type: String },
  },

  // Activities
  activities: [{
    name: { type: String, required: true },
    description: { type: String },
    type: { type: String, enum: ['sightseeing', 'adventure', 'culture', 'gastronomy', 'sport', 'nightlife', 'wellness', 'shopping', 'other'] },
    estimatedCost: { type: Number },
    duration: { type: String },
    link: { type: String },
  }],

  // Food & Diet
  foodNotes: { type: String },
  recommendedRestaurants: [{ name: String, cuisine: String, priceRange: String, address: String, link: String }],
  images: [{ type: String }], // Cloudinary URLs
});

const travelProposalSchema = new mongoose.Schema({
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, maxlength: 2000 },
  coverImages: [{ type: String }], // Cloudinary URLs - used for swipe cards

  // Trip details
  category: [{ type: String, enum: ['adventure', 'cultural', 'relaxation', 'gastronomy', 'sport', 'eco', 'luxury', 'backpacking', 'family'] }],
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  totalDuration: { type: String }, // computed or manual
  departureCity: { type: String, required: true },
  departureCountry: { type: String, required: true },
  destinationCountries: [{ type: String }],

  // Group & languages
  groupType: { type: String, enum: ['solo', 'duo', 'small_group', 'large_group'], required: true },
  totalSpots: { type: Number, required: true, min: 1, max: 100 },
  takenSpots: { type: Number, default: 0 },
  minAge: { type: Number },
  maxAge: { type: Number },
  languagesSpoken: [{ type: String }],
  levelRequired: { type: String, enum: ['beginner', 'intermediate', 'experienced', 'any'], default: 'any' },

  // Budget
  pricePerPerson: { type: Number, required: true },
  currency: { type: String, default: 'EUR' },
  priceIncludes: [{ type: String }],
  priceExcludes: [{ type: String }],
  estimatedTotalBudget: { type: Number },

  // Diet & health
  dietOptions: [{ type: String, enum: ['omnivore', 'vegetarian', 'vegan', 'halal', 'kosher', 'gluten_free', 'other'] }],
  healthRequirements: { type: String },
  requiredVaccinations: [{ type: String }],

  // Security & legal
  requiresIdVerification: { type: Boolean, default: true },
  cancellationPolicy: { type: String, enum: ['flexible', 'moderate', 'strict'], default: 'moderate' },
  refundPolicy: { type: String },
  insuranceRecommended: { type: Boolean, default: true },

  // Route stops
  itinerary: [stopSchema],

  // Status management
  status: { type: String, enum: ['draft', 'open', 'full', 'closed', 'cancelled', 'completed'], default: 'draft' },
  registrationDeadline: { type: Date },
  publishedAt: { type: Date },

  // Community
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },

  // Tags
  tags: [{ type: String }],

  // Stats
  viewCount: { type: Number, default: 0 },
  swipeRightCount: { type: Number, default: 0 },

  // Ratings
  rating: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0 },
}, { timestamps: true });

travelProposalSchema.index({ status: 1, startDate: 1 });
travelProposalSchema.index({ destinationCountries: 1 });
travelProposalSchema.index({ category: 1 });
travelProposalSchema.index({ creator: 1 });
travelProposalSchema.index({ '$**': 'text' });

module.exports = mongoose.model('TravelProposal', travelProposalSchema);
