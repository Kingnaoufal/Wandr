const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, maxlength: 2000 },
  attachments: [{ type: String }],
  type: { type: String, enum: ['text', 'image', 'system'], default: 'text' },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  editedAt: { type: Date },
  deletedAt: { type: Date },
}, { timestamps: true });

messageSchema.index({ community: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);
