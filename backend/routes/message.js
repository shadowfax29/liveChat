const express = require('express');
const Message = require('../models/Message');
const Chat = require('../models/Chat');
const auth = require('../middleware/auth');

const router = express.Router();

// Get messages for a chat
router.get('/chat/:chatId', auth, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    // Check if user has access to this chat
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      'participants.user': req.userId,
      isDeleted: false
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found'
      });
    }

    const messages = await Message.find({
      chat: req.params.chatId,
      isDeleted: false
    })
      .populate('sender', 'name email avatar status')
      .populate('replyTo')
      .populate('reactions.user', 'name email avatar')
      .populate('readBy.user', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

   // Reverse to chronological order
   const orderedMessages = messages.reverse();

   // 👉 New: Group messages by date
   const groupedMessages = orderedMessages.reduce((acc, msg) => {
     const dateKey = msg.createdAt.toISOString().split('T')[0];
     if (!acc[dateKey]) acc[dateKey] = [];
     acc[dateKey].push(msg);
     return acc;
   }, {});

   res.json({
     success: true,
     data: orderedMessages,     // your existing response
     groupedMessages            // 👈 just added new key
   });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Search messages
router.get('/search', auth, async (req, res) => {
  try {
    const { q, chatId, limit = 20 } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters long'
      });
    }

    // Build query
    let query = {
      content: new RegExp(q.trim(), 'i'),
      isDeleted: false
    };

    // If chatId is specified, search only in that chat
    if (chatId) {
      // Verify user has access to the chat
      const chat = await Chat.findOne({
        _id: chatId,
        'participants.user': req.userId,
        isDeleted: false
      });

      if (!chat) {
        return res.status(404).json({
          success: false,
          message: 'Chat not found'
        });
      }

      query.chat = chatId;
    } else {
      // Search only in chats the user has access to
      const userChats = await Chat.find({
        'participants.user': req.userId,
        isDeleted: false
      }).select('_id');

      query.chat = { $in: userChats.map(chat => chat._id) };
    }

    const messages = await Message.find(query)
      .populate('sender', 'name email avatar status')
      .populate('chat', 'name type')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Search messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Mark message as read
router.put('/:messageId/read', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user has access to this chat
    const chat = await Chat.findOne({
      _id: message.chat,
      'participants.user': req.userId,
      isDeleted: false
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found'
      });
    }

    // Add read receipt if not already read
    const alreadyRead = message.readBy.some(
      read => read.user.toString() === req.userId.toString()
    );

    if (!alreadyRead) {
      message.readBy.push({
        user: req.userId,
        readAt: new Date()
      });
      await message.save();
    }

    res.json({
      success: true,
      message: 'Message marked as read'
    });
  } catch (error) {
    console.error('Mark message as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Add reaction to message
router.post('/:messageId/reactions', auth, async (req, res) => {
  try {
    const { emoji } = req.body;

    if (!emoji) {
      return res.status(400).json({
        success: false,
        message: 'Emoji is required'
      });
    }

    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user has access to this chat
    const chat = await Chat.findOne({
      _id: message.chat,
      'participants.user': req.userId,
      isDeleted: false
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found'
      });
    }

    // Check if user already reacted with this emoji
    const existingReaction = message.reactions.find(
      r => r.user.toString() === req.userId.toString() && r.emoji === emoji
    );

    if (existingReaction) {
      // Remove existing reaction
      message.reactions = message.reactions.filter(
        r => !(r.user.toString() === req.userId.toString() && r.emoji === emoji)
      );
    } else {
      // Add new reaction
      message.reactions.push({
        user: req.userId,
        emoji,
        timestamp: new Date()
      });
    }

    await message.save();
    await message.populate('reactions.user', 'name email avatar');

    res.json({
      success: true,
      data: message.reactions,
      message: existingReaction ? 'Reaction removed' : 'Reaction added'
    });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Edit message
router.put('/:messageId', auth, async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
      });
    }

    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user is the sender
    if (message.sender.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own messages'
      });
    }

    // Check if message is not deleted
    if (message.isDeleted) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit deleted message'
      });
    }

    // Edit message
    await message.editMessage(content);
    await message.populate('sender', 'name email avatar status');
    await message.populate('reactions.user', 'name email avatar');
    await message.populate('readBy.user', 'name email avatar');

    res.json({
      success: true,
      data: message,
      message: 'Message edited successfully'
    });
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete message
router.delete('/:messageId', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user is the sender
    if (message.sender.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own messages'
      });
    }

    // Soft delete
    message.isDeleted = true;
    message.content = 'This message was deleted';
    await message.save();

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;