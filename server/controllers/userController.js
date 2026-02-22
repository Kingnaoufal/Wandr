const User = require('../models/User');
const TravelProposal = require('../models/TravelProposal');
const ExperienceReview = require('../models/ExperienceReview');
const Community = require('../models/Community');

exports.getMe = async (req, res) => {
  res.json({ user: req.user.toPublicJSON() });
};

exports.updateProfile = async (req, res) => {
  const allowed = ['firstName', 'lastName', 'bio', 'languages', 'nationality', 'dateOfBirth', 'gender', 'paypalEmail'];
  const updates = {};
  allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

  try {
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ user: user.toPublicJSON() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.completeOnboarding = async (req, res) => {
  const { travelPreferences, dateOfBirth, gender, nationality, languages, bio } = req.body;
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { travelPreferences, dateOfBirth, gender, nationality, languages, bio, isOnboardingComplete: true },
      { new: true }
    );
    res.json({ user: user.toPublicJSON() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.uploadAvatar = async (req, res) => {
  if (!req.body.avatarUrl) return res.status(400).json({ error: 'No avatar URL provided' });
  const user = await User.findByIdAndUpdate(req.user._id, { avatar: req.body.avatarUrl }, { new: true });
  res.json({ user: user.toPublicJSON() });
};

exports.submitIdVerification = async (req, res) => {
  const { idDocumentType, idDocumentUrl } = req.body;
  try {
    const user = await User.findByIdAndUpdate(req.user._id, {
      'verification.idDocumentType': idDocumentType,
      'verification.idDocumentUrl': idDocumentUrl,
      'verification.idDocumentStatus': 'pending',
      'verification.submittedAt': new Date(),
    }, { new: true });
    res.json({ message: 'ID document submitted for review', user: user.toPublicJSON() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getSwipeFeed = async (req, res) => {
  const user = req.user;
  const { type = 'all', limit = 10 } = req.query;
  const alreadySeen = user.swiped || [];

  try {
    const results = [];

    if (type !== 'review') {
      const proposals = await TravelProposal.find({
        _id: { $nin: alreadySeen },
        status: 'open',
        creator: { $ne: user._id },
      })
        .limit(parseInt(limit))
        .populate('creator', 'firstName lastName avatar rating')
        .sort({ publishedAt: -1 });

      proposals.forEach(p => results.push({ ...p.toObject(), itemType: 'proposal' }));
    }

    if (type !== 'proposal') {
      const reviews = await ExperienceReview.find({
        _id: { $nin: alreadySeen },
        author: { $ne: user._id },
      })
        .limit(parseInt(limit))
        .populate('author', 'firstName lastName avatar rating')
        .sort({ createdAt: -1 });

      reviews.forEach(r => results.push({ ...r.toObject(), itemType: 'review' }));
    }

    // Shuffle
    results.sort(() => Math.random() - 0.5);
    res.json({ items: results.slice(0, parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.recordSwipe = async (req, res) => {
  const { itemId, direction, itemType } = req.body;
  try {
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { swiped: itemId } });

    if (direction === 'right') {
      // Update swipe count on the proposal/review
      if (itemType === 'proposal') {
        await TravelProposal.findByIdAndUpdate(itemId, { $inc: { swipeRightCount: 1 } });
      } else {
        await ExperienceReview.findByIdAndUpdate(itemId, { $inc: { swipeRightCount: 1 } });
      }
      return res.json({ action: 'joined_interest', itemId, itemType });
    }

    res.json({ action: 'skipped', itemId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getUserCommunities = async (req, res) => {
  try {
    const communities = await Community.find({ 'members.user': req.user._id })
      .populate('refId', 'title coverImages startDate');
    res.json({ communities });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
