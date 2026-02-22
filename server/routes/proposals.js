const express = require('express');
const router = express.Router();
const { protect, verifiedOnly } = require('../middleware/auth');
const {
  createProposal, getProposals, getProposal,
  updateProposal, deleteProposal, publishProposal, closeProposal, cancelProposal,
  getMyProposals, getBookings, updateBookingStatus,
} = require('../controllers/proposalController');

router.post('/', protect, verifiedOnly, createProposal);
router.get('/', protect, getProposals);
router.get('/mine', protect, getMyProposals);
router.get('/:id', protect, getProposal);
router.put('/:id', protect, updateProposal);
router.delete('/:id', protect, deleteProposal);
router.post('/:id/publish', protect, publishProposal);
router.post('/:id/close', protect, closeProposal);
router.post('/:id/cancel', protect, cancelProposal);
router.get('/:id/bookings', protect, getBookings);
router.put('/:id/bookings/:bookingId', protect, updateBookingStatus);

module.exports = router;
