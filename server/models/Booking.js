const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  proposal: { type: mongoose.Schema.Types.ObjectId, ref: 'TravelProposal', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },

  // Participants
  participants: [{
    firstName: String,
    lastName: String,
    dateOfBirth: Date,
    passportNumber: String,
    nationality: String,
    diet: String,
    healthNotes: String,
  }],
  participantCount: { type: Number, required: true, min: 1 },

  // Pricing
  pricePerPerson: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  platformFee: { type: Number, required: true },
  netAmount: { type: Number, required: true }, // What creator receives
  currency: { type: String, default: 'EUR' },

  // Payment
  paymentMethod: { type: String, enum: ['stripe', 'paypal'] },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'], default: 'pending' },
  stripePaymentIntentId: { type: String },
  paypalOrderId: { type: String },
  paidAt: { type: Date },

  // Booking status
  status: {
    type: String,
    enum: ['pending_payment', 'confirmed', 'waitlisted', 'rejected', 'cancelled_by_user', 'cancelled_by_creator', 'completed'],
    default: 'pending_payment',
  },

  // Identity doc submission
  idDocumentUrl: { type: String },
  idVerificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },

  // Cancellation & refund
  cancellationRequestedAt: { type: Date },
  cancellationReason: { type: String },
  refundAmount: { type: Number, default: 0 },
  refundedAt: { type: Date },

  // Notes
  userMessage: { type: String, maxlength: 500 },
  creatorNotes: { type: String, maxlength: 500 },
}, { timestamps: true });

bookingSchema.index({ proposal: 1, user: 1 });
bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ paymentStatus: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
