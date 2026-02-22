const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Community = require('../models/Community');

const socketHandler = (io) => {
  // Auth middleware for socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication error'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('firstName lastName avatar');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.user.firstName} (${socket.id})`);

    // Join personal room
    socket.join(`user:${socket.user._id}`);

    // Join a community room
    socket.on('join_community', async (communityId) => {
      try {
        const community = await Community.findById(communityId);
        if (!community) return socket.emit('error', { message: 'Community not found' });

        const isMember = community.members.some(m => m.user.equals(socket.user._id));
        if (!isMember) return socket.emit('error', { message: 'Not a member of this community' });

        socket.join(`community:${communityId}`);
        socket.to(`community:${communityId}`).emit('user_joined', {
          userId: socket.user._id,
          name: socket.user.firstName,
        });
        console.log(`📍 ${socket.user.firstName} joined community ${communityId}`);
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // Leave a community room
    socket.on('leave_community', (communityId) => {
      socket.leave(`community:${communityId}`);
      socket.to(`community:${communityId}`).emit('user_left', {
        userId: socket.user._id,
        name: socket.user.firstName,
      });
    });

    // Typing indicator
    socket.on('typing_start', ({ communityId }) => {
      socket.to(`community:${communityId}`).emit('user_typing', {
        userId: socket.user._id,
        name: socket.user.firstName,
      });
    });

    socket.on('typing_stop', ({ communityId }) => {
      socket.to(`community:${communityId}`).emit('user_stopped_typing', {
        userId: socket.user._id,
      });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.user.firstName}`);
    });
  });
};

module.exports = socketHandler;
