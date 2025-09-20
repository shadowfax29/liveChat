const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['message', 'mention', 'group_invite', 'group_removal', 'reaction', 'system'],
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  chat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat'
  },
  message: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  fromUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  metadata: {
    // Additional data for specific notification types
    action: String,
    data: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Index for efficient queries
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ isRead: 1 });
notificationSchema.index({ type: 1 });

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Method to mark as unread
notificationSchema.methods.markAsUnread = function() {
  this.isRead = false;
  this.readAt = undefined;
  return this.save();
};

// Static method to create notification
notificationSchema.statics.createNotification = async function(data) {
  const {
    type,
    title,
    message,
    user,
    chat,
    message: messageRef,
    fromUser,
    metadata
  } = data;

  const notification = new this({
    type,
    title,
    message,
    user,
    chat,
    message: messageRef,
    fromUser,
    metadata
  });

  return notification.save();
};

// Static method to get user notifications with pagination
notificationSchema.statics.getUserNotifications = async function(userId, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  
  return this.find({ user: userId })
    .populate('chat', 'name type')
    .populate('message', 'content type')
    .populate('fromUser', 'name email avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

// Static method to mark all notifications as read
notificationSchema.statics.markAllAsRead = async function(userId) {
  return this.updateMany(
    { user: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function(userId) {
  return this.countDocuments({ user: userId, isRead: false });
};

// Static method to create mention notification
notificationSchema.statics.createMentionNotification = async function(data) {
  const { message, mentionedUser, chat, fromUser } = data;
  
  return this.createNotification({
    type: 'mention',
    title: 'Mentioned in chat',
    message: `${fromUser.name} mentioned you in ${chat.name || 'a chat'}`,
    user: mentionedUser,
    chat: chat._id,
    message: message._id,
    fromUser: fromUser._id
  });
};

// Static method to create group invite notification
notificationSchema.statics.createGroupInviteNotification = async function(data) {
  const { group, invitedUser, fromUser } = data;
  
  return this.createNotification({
    type: 'group_invite',
    title: 'Added to group',
    message: `${fromUser.name} added you to group "${group.name}"`,
    user: invitedUser,
    chat: group._id,
    fromUser: fromUser._id
  });
};

// Static method to create group removal notification
notificationSchema.statics.createGroupRemovalNotification = async function(data) {
  const { group, removedUser, fromUser } = data;
  
  return this.createNotification({
    type: 'group_removal',
    title: 'Removed from group',
    message: `${fromUser.name} removed you from group "${group.name}"`,
    user: removedUser,
    chat: group._id,
    fromUser: fromUser._id
  });
};

// Ensure virtual fields are serialized
notificationSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Notification', notificationSchema);
