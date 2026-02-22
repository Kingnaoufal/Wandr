const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getCommunity, joinCommunity, leaveCommunity,
  getMessages, sendMessage,
} = require('../controllers/communityController');

router.get('/:id', protect, getCommunity);
router.post('/:id/join', protect, joinCommunity);
router.post('/:id/leave', protect, leaveCommunity);
router.get('/:id/messages', protect, getMessages);
router.post('/:id/messages', protect, sendMessage);

module.exports = router;
