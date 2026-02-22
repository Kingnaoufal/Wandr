const Community = require('../models/Community');
const Message = require('../models/Message');

exports.getCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('members.user', 'firstName lastName avatar rating');
    if (!community) return res.status(404).json({ error: 'Community not found' });

    const isMember = community.members.some(m => m.user._id.equals(req.user._id));
    if (!isMember) return res.status(403).json({ error: 'You must join this community first' });

    res.json({ community });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.joinCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ error: 'Community not found' });

    const alreadyMember = community.members.some(m => m.user.equals(req.user._id));
    if (alreadyMember) return res.status(400).json({ error: 'Already a member' });

    if (community.maxMembers > 0 && community.members.length >= community.maxMembers) {
      return res.status(400).json({ error: 'Community is full' });
    }

    community.members.push({ user: req.user._id, role: 'member', status: 'confirmed' });
    await community.save();

    // Send system message
    await Message.create({
      community: community._id,
      sender: req.user._id,
      content: `${req.user.firstName} has joined the community!`,
      type: 'system',
    });

    res.json({ message: 'Joined community', community });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.leaveCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ error: 'Community not found' });

    community.members = community.members.filter(m => !m.user.equals(req.user._id));
    await community.save();
    res.json({ message: 'Left community' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMessages = async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ error: 'Community not found' });

    const isMember = community.members.some(m => m.user.equals(req.user._id));
    if (!isMember) return res.status(403).json({ error: 'Not a member' });

    const messages = await Message.find({ community: req.params.id, deletedAt: null })
      .populate('sender', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ messages: messages.reverse() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ error: 'Community not found' });

    const isMember = community.members.some(m => m.user.equals(req.user._id));
    if (!isMember) return res.status(403).json({ error: 'Not a member' });

    const message = await Message.create({
      community: req.params.id,
      sender: req.user._id,
      content: req.body.content,
      attachments: req.body.attachments || [],
    });

    await message.populate('sender', 'firstName lastName avatar');

    // Emit via Socket.io
    if (req.io) {
      req.io.to(`community:${req.params.id}`).emit('new_message', message);
    }

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
