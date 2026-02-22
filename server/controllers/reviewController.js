const ExperienceReview = require('../models/ExperienceReview');
const Community = require('../models/Community');

exports.createReview = async (req, res) => {
  try {
    const review = await ExperienceReview.create({ ...req.body, author: req.user._id });

    // Auto-create community
    const community = await Community.create({
      type: 'review',
      refId: review._id,
      refModel: 'ExperienceReview',
      name: review.title,
      description: review.summary,
      coverImage: review.coverImages?.[0],
      members: [{ user: req.user._id, role: 'creator', status: 'confirmed' }],
    });

    review.community = community._id;
    await review.save();

    res.status(201).json({ review, community });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getReviews = async (req, res) => {
  const { country, category, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (country) filter.destinationCountries = country;
  if (category) filter.category = { $in: Array.isArray(category) ? category : [category] };

  try {
    const total = await ExperienceReview.countDocuments(filter);
    const reviews = await ExperienceReview.find(filter)
      .populate('author', 'firstName lastName avatar rating')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ reviews, total, page: Number(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getReview = async (req, res) => {
  try {
    const review = await ExperienceReview.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewCount: 1 } },
      { new: true }
    ).populate('author', 'firstName lastName avatar rating languages nationality')
     .populate('community');

    if (!review) return res.status(404).json({ error: 'Review not found' });
    res.json({ review });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateReview = async (req, res) => {
  try {
    const review = await ExperienceReview.findOneAndUpdate(
      { _id: req.params.id, author: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!review) return res.status(404).json({ error: 'Review not found or not authorized' });
    res.json({ review });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    const review = await ExperienceReview.findOneAndDelete({ _id: req.params.id, author: req.user._id });
    if (!review) return res.status(404).json({ error: 'Review not found' });
    res.json({ message: 'Review deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.likeReview = async (req, res) => {
  try {
    const review = await ExperienceReview.findById(req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found' });

    const liked = review.likes.includes(req.user._id);
    if (liked) {
      review.likes = review.likes.filter(id => !id.equals(req.user._id));
    } else {
      review.likes.push(req.user._id);
    }
    await review.save();
    res.json({ liked: !liked, likeCount: review.likes.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMyReviews = async (req, res) => {
  try {
    const reviews = await ExperienceReview.find({ author: req.user._id }).sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
