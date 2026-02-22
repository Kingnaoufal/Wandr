const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createReview, getReviews, getReview,
  updateReview, deleteReview, likeReview, getMyReviews,
} = require('../controllers/reviewController');

router.post('/', protect, createReview);
router.get('/', protect, getReviews);
router.get('/mine', protect, getMyReviews);
router.get('/:id', protect, getReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);
router.post('/:id/like', protect, likeReview);

module.exports = router;
