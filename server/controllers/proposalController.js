const TravelProposal = require('../models/TravelProposal');
const Community = require('../models/Community');
const Booking = require('../models/Booking');

exports.createProposal = async (req, res) => {
  try {
    const proposal = await TravelProposal.create({ ...req.body, creator: req.user._id, status: 'draft' });
    res.status(201).json({ proposal });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getProposals = async (req, res) => {
  const { country, category, minPrice, maxPrice, startDate, page = 1, limit = 20 } = req.query;
  const filter = { status: 'open' };

  if (country) filter.destinationCountries = country;
  if (category) filter.category = { $in: Array.isArray(category) ? category : [category] };
  if (minPrice || maxPrice) filter.pricePerPerson = {};
  if (minPrice) filter.pricePerPerson.$gte = Number(minPrice);
  if (maxPrice) filter.pricePerPerson.$lte = Number(maxPrice);
  if (startDate) filter.startDate = { $gte: new Date(startDate) };

  try {
    const total = await TravelProposal.countDocuments(filter);
    const proposals = await TravelProposal.find(filter)
      .populate('creator', 'firstName lastName avatar rating verification.isVerified')
      .sort({ publishedAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ proposals, total, page: Number(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getProposal = async (req, res) => {
  try {
    const proposal = await TravelProposal.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewCount: 1 } },
      { new: true }
    ).populate('creator', 'firstName lastName avatar rating languages nationality verification.isVerified')
     .populate('community');

    if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
    res.json({ proposal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateProposal = async (req, res) => {
  try {
    const proposal = await TravelProposal.findOne({ _id: req.params.id, creator: req.user._id });
    if (!proposal) return res.status(404).json({ error: 'Proposal not found or not authorized' });
    if (['closed', 'cancelled', 'completed'].includes(proposal.status)) {
      return res.status(400).json({ error: 'Cannot edit a closed/cancelled proposal' });
    }

    Object.assign(proposal, req.body);
    await proposal.save();
    res.json({ proposal });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.deleteProposal = async (req, res) => {
  try {
    const proposal = await TravelProposal.findOne({ _id: req.params.id, creator: req.user._id });
    if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
    if (proposal.takenSpots > 0) return res.status(400).json({ error: 'Cannot delete a proposal with confirmed bookings' });

    await proposal.deleteOne();
    res.json({ message: 'Proposal deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.publishProposal = async (req, res) => {
  try {
    const proposal = await TravelProposal.findOne({ _id: req.params.id, creator: req.user._id });
    if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

    proposal.status = 'open';
    proposal.publishedAt = new Date();

    // Auto-create community
    const community = await Community.create({
      type: 'proposal',
      refId: proposal._id,
      refModel: 'TravelProposal',
      name: proposal.title,
      description: proposal.description,
      coverImage: proposal.coverImages[0],
      maxMembers: proposal.totalSpots,
      members: [{ user: req.user._id, role: 'creator', status: 'confirmed' }],
    });

    proposal.community = community._id;
    await proposal.save();
    res.json({ proposal, community });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.closeProposal = async (req, res) => {
  try {
    const proposal = await TravelProposal.findOne({ _id: req.params.id, creator: req.user._id });
    if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

    proposal.status = 'closed';
    await proposal.save();
    res.json({ proposal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.cancelProposal = async (req, res) => {
  try {
    const proposal = await TravelProposal.findOne({ _id: req.params.id, creator: req.user._id });
    if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
    if (!['open', 'closed', 'full'].includes(proposal.status))
      return res.status(400).json({ error: 'Cannot cancel this proposal' });
    proposal.status = 'cancelled';
    await proposal.save();
    res.json({ proposal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMyProposals = async (req, res) => {
  try {
    const proposals = await TravelProposal.find({ creator: req.user._id }).sort({ createdAt: -1 });
    res.json({ proposals });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBookings = async (req, res) => {
  try {
    const proposal = await TravelProposal.findOne({ _id: req.params.id, creator: req.user._id });
    if (!proposal) return res.status(403).json({ error: 'Not authorized' });

    const bookings = await Booking.find({ proposal: req.params.id })
      .populate('user', 'firstName lastName email avatar verification.isVerified');
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const proposal = await TravelProposal.findOne({ _id: req.params.id, creator: req.user._id });
    if (!proposal) return res.status(403).json({ error: 'Not authorized' });

    const booking = await Booking.findByIdAndUpdate(
      req.params.bookingId,
      { status: req.body.status, creatorNotes: req.body.notes },
      { new: true }
    );

    if (req.body.status === 'confirmed' && booking.community) {
      await Community.findByIdAndUpdate(proposal.community, {
        $addToSet: { members: { user: booking.user, role: 'member', status: 'confirmed' } }
      });
    }

    res.json({ booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
