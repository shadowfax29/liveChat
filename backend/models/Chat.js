const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['direct', 'group'],
    required: true
  },
  name: {
    type: String,
    required: function() {
      return this.type === 'group';
    },
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    lastReadMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  settings: {
    allowMembersToInvite: {
      type: Boolean,
      default: true
    },
    allowMembersToEditGroup: {
      type: Boolean,
      default: false
    },
    allowMembersToDeleteMessages: {
      type: Boolean,
      default: false
    },
    muteNotifications: {
      type: Boolean,
      default: false
    }
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for efficient queries
chatSchema.index({ 'participants.user': 1 });
chatSchema.index({ type: 1, updatedAt: -1 });
chatSchema.index({ isArchived: 1, isDeleted: 1 });

// Virtual for unread count (calculated dynamically)
chatSchema.virtual('unreadCount').get(function() {
  // This would be calculated based on user's last read message
  return 0; // Placeholder - implement based on your needs
});

// Method to add participant
chatSchema.methods.addParticipant = function(userId, role = 'member') {
  const existingParticipant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (!existingParticipant) {
    this.participants.push({
      user: userId,
      role,
      joinedAt: new Date()
    });
  }
  
  return this.save();
};

// Method to remove participant
chatSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(
    p => p.user.toString() !== userId.toString()
  );
  
  return this.save();
};

// Method to update participant role
chatSchema.methods.updateParticipantRole = function(userId, role) {
  const participant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (participant) {
    participant.role = role;
  }
  
  return this.save();
};

// Method to check if user is participant
chatSchema.methods.isParticipant = function(userId) {
  return this.participants.some(
    p => p.user.toString() === userId.toString() && p.isActive
  );
};

// Method to get other participants (excluding current user)
chatSchema.methods.getOtherParticipants = function(userId) {
  return this.participants.filter(
    p => p.user.toString() !== userId.toString() && p.isActive
  );
};

// Static method to find or create direct chat
chatSchema.statics.findOrCreateDirectChat = async function(user1Id, user2Id) {
  let chat = await this.findOne({
    type: 'direct',
    'participants.user': { $all: [user1Id, user2Id] },
    'participants.2': { $exists: false } // Ensure only 2 participants
  }).populate('participants.user', 'name email avatar status');

  if (!chat) {
    chat = new this({
      type: 'direct',
      participants: [
        { user: user1Id, role: 'member' },
        { user: user2Id, role: 'member' }
      ]
    });
    
    await chat.save();
    await chat.populate('participants.user', 'name email avatar status');
  }

  return chat;
};

// Ensure virtual fields are serialized
chatSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Chat', chatSchema);
