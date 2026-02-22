const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Booking = require('../models/Booking');
const TravelProposal = require('../models/TravelProposal');

const PLATFORM_FEE_PERCENT = Number(process.env.PLATFORM_FEE_PERCENT || 5) / 100;

// ────── STRIPE ──────
exports.createStripePaymentIntent = async (req, res) => {
  const { proposalId, participantCount, participants, userMessage } = req.body;
  try {
    const proposal = await TravelProposal.findById(proposalId);
    if (!proposal || proposal.status !== 'open') return res.status(400).json({ error: 'Proposal not available' });

    const available = proposal.totalSpots - proposal.takenSpots;
    if (participantCount > available) return res.status(400).json({ error: `Only ${available} spots left` });

    const totalAmount = proposal.pricePerPerson * participantCount;
    const platformFee = Math.round(totalAmount * PLATFORM_FEE_PERCENT);
    const netAmount = totalAmount - platformFee;

    const booking = await Booking.create({
      proposal: proposalId,
      user: req.user._id,
      community: proposal.community,
      participants,
      participantCount,
      pricePerPerson: proposal.pricePerPerson,
      totalAmount,
      platformFee,
      netAmount,
      currency: proposal.currency,
      paymentMethod: 'stripe',
      userMessage,
    });

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100), // cents
      currency: proposal.currency.toLowerCase(),
      metadata: { bookingId: booking._id.toString(), proposalId, userId: req.user._id.toString() },
    });

    booking.stripePaymentIntentId = intent.id;
    await booking.save();

    res.json({ clientSecret: intent.client_secret, bookingId: booking._id, amount: totalAmount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.stripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return res.status(400).json({ error: 'Webhook signature verification failed' });
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    const booking = await Booking.findOne({ stripePaymentIntentId: intent.id });
    if (booking) {
      booking.paymentStatus = 'paid';
      booking.status = 'confirmed';
      booking.paidAt = new Date();
      await booking.save();
      await TravelProposal.findByIdAndUpdate(booking.proposal, { $inc: { takenSpots: booking.participantCount } });
    }
  } else if (event.type === 'payment_intent.payment_failed') {
    const intent = event.data.object;
    const booking = await Booking.findOne({ stripePaymentIntentId: intent.id });
    if (booking) {
      booking.paymentStatus = 'failed';
      await booking.save();
    }
  }

  res.json({ received: true });
};

// ────── PAYPAL ──────
exports.createPaypalOrder = async (req, res) => {
  const { proposalId, participantCount, participants, userMessage } = req.body;
  try {
    const proposal = await TravelProposal.findById(proposalId);
    if (!proposal || proposal.status !== 'open') return res.status(400).json({ error: 'Proposal not available' });

    const totalAmount = proposal.pricePerPerson * participantCount;
    const platformFee = Math.round(totalAmount * PLATFORM_FEE_PERCENT * 100) / 100;
    const netAmount = totalAmount - platformFee;

    const booking = await Booking.create({
      proposal: proposalId,
      user: req.user._id,
      community: proposal.community,
      participants,
      participantCount,
      pricePerPerson: proposal.pricePerPerson,
      totalAmount,
      platformFee,
      netAmount,
      currency: proposal.currency,
      paymentMethod: 'paypal',
      userMessage,
    });

    // PayPal order creation via REST API (using fetch to avoid SDK issues)
    const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
    const baseUrl = process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

    const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    });
    const { access_token } = await tokenRes.json();

    const orderRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          amount: { currency_code: proposal.currency, value: totalAmount.toFixed(2) },
          custom_id: booking._id.toString(),
        }],
      }),
    });
    const order = await orderRes.json();

    booking.paypalOrderId = order.id;
    await booking.save();

    res.json({ orderId: order.id, bookingId: booking._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.capturePaypalOrder = async (req, res) => {
  try {
    const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
    const baseUrl = process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

    const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    });
    const { access_token } = await tokenRes.json();

    const captureRes = await fetch(`${baseUrl}/v2/checkout/orders/${req.params.orderId}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' },
    });
    const capture = await captureRes.json();

    if (capture.status === 'COMPLETED') {
      const booking = await Booking.findOne({ paypalOrderId: req.params.orderId });
      if (booking) {
        booking.paymentStatus = 'paid';
        booking.status = 'confirmed';
        booking.paidAt = new Date();
        await booking.save();
        await TravelProposal.findByIdAndUpdate(booking.proposal, { $inc: { takenSpots: booking.participantCount } });
      }
    }

    res.json({ capture });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('proposal', 'title coverImages startDate endDate pricePerPerson status cancellationPolicy community')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.requestCancellation = async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.bookingId, user: req.user._id });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (['cancelled_by_user', 'refunded'].includes(booking.status)) {
      return res.status(400).json({ error: 'Booking already cancelled' });
    }

    booking.status = 'cancelled_by_user';
    booking.cancellationRequestedAt = new Date();
    booking.cancellationReason = req.body.reason;

    // Basic refund logic based on cancellation policy
    const proposal = await booking.populate('proposal', 'cancellationPolicy startDate');
    const daysToTrip = Math.floor((new Date(proposal.proposal.startDate) - Date.now()) / (1000 * 60 * 60 * 24));

    let refundPercent = 0;
    if (proposal.proposal.cancellationPolicy === 'flexible') {
      refundPercent = daysToTrip > 7 ? 100 : daysToTrip > 1 ? 50 : 0;
    } else if (proposal.proposal.cancellationPolicy === 'moderate') {
      refundPercent = daysToTrip > 14 ? 100 : daysToTrip > 7 ? 50 : 0;
    } else {
      refundPercent = daysToTrip > 30 ? 50 : 0;
    }

    booking.refundAmount = Math.round((booking.totalAmount * refundPercent) / 100);
    await booking.save();

    if (refundPercent > 0 && booking.paymentMethod === 'stripe' && booking.stripePaymentIntentId) {
      await stripe.refunds.create({
        payment_intent: booking.stripePaymentIntentId,
        amount: Math.round(booking.refundAmount * 100),
      });
      booking.paymentStatus = refundPercent === 100 ? 'refunded' : 'partially_refunded';
      booking.refundedAt = new Date();
      await booking.save();
    }

    res.json({ booking, refundAmount: booking.refundAmount, refundPercent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
