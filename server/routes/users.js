const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getMe, updateProfile, completeOnboarding, uploadAvatar,
  submitIdVerification, getSwipeFeed, recordSwipe, getUserCommunities,
} = require('../controllers/userController');

router.get('/me', protect, getMe);
router.put('/me', protect, updateProfile);
router.post('/me/onboarding', protect, completeOnboarding);
router.post('/me/avatar', protect, uploadAvatar);
router.post('/me/verify-id', protect, submitIdVerification);
router.get('/me/communities', protect, getUserCommunities);
router.get('/feed', protect, getSwipeFeed);
router.post('/swipe', protect, recordSwipe);

module.exports = router;
