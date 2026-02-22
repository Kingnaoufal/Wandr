const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createStripePaymentIntent, stripeWebhook,
  createPaypalOrder, capturePaypalOrder,
  getMyBookings, requestCancellation,
} = require('../controllers/paymentController');

// Stripe webhook must use raw body
router.post('/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

router.post('/stripe/create-intent', protect, createStripePaymentIntent);
router.post('/paypal/create-order', protect, createPaypalOrder);
router.post('/paypal/capture/:orderId', protect, capturePaypalOrder);
router.get('/bookings', protect, getMyBookings);
router.post('/bookings/:bookingId/cancel', protect, requestCancellation);

module.exports = router;
