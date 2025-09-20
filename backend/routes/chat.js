const express = require('express');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');
const Notification = require('../models/Notification');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user's chats
router.get('/', auth, async (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    let query = {
      'participants.user': req.userId,
      isDeleted: false
    };

    if (type) {
      query.type = type;
    }

    const chats = await Chat.find(query)
      .populate('participants.user', 'name email avatar status lastSeen')
      .populate('lastMessage')
      .populate('lastMessage.sender', 'name email avatar')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Calculate unread count for each chat
    const chatsWithUnreadCount = await Promise.all(
      chats.map(async (chat) => {
        const unreadCount = await Message.countDocuments({
          chat: chat._id,
          sender: { $ne: req.userId },
          readBy: { $not: { $elemMatch: { user: req.userId } } },
          isDeleted: false
        });

        return {
          ...chat.toObject(),
          unreadCount
        };
      })
    );

    res.json({
      success: true,
      data: chatsWithUnreadCount
    });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get specific chat
router.get('/:chatId', auth, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      'participants.user': req.userId,
      isDeleted: false
    })
      .populate('participants.user', 'name email avatar status lastSeen')
      .populate('lastMessage')
      .populate('lastMessage.sender', 'name email avatar');

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found'
      });
    }

    res.json({
      success: true,
      data: chat
    });
  } catch (error) {
    console.error('Get chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create direct chat
router.post('/direct', auth, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    if (userId === req.userId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create chat with yourself'
      });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Find or create direct chat
    const chat = await Chat.findOrCreateDirectChat(req.userId, userId);

    if (!chat) {
      return res.status(500).json({
        success: false,
        message: 'Failed to create or find chat'
      });
    }

    res.status(201).json({
      success: true,
      data: chat,
      message: 'Direct chat created successfully'
    });
  } catch (error) {
    console.error('Create direct chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create group chat
router.post('/group', auth, async (req, res) => {
  try {
    const { name, description, participants } = req.body;

    // Basic validation
    if (!name || !participants || !Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Group name and participants are required'
      });
    }

    // Remove duplicates and remove the creator if included
    const uniqueParticipants = [
      ...new Set(participants.filter(p => p !== req.userId))
    ];

    if (uniqueParticipants.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Participants cannot be empty or only include the creator'
      });
    }

    // Validate participant IDs
    const invalidIds = uniqueParticipants.filter(p => !mongoose.Types.ObjectId.isValid(p));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid participant ID(s)',
        invalidIds
      });
    }

    // Check if all participants exist in DB
    const users = await User.find({ _id: { $in: uniqueParticipants } });
    const foundIds = users.map(u => u._id.toString());
    const missingIds = uniqueParticipants.filter(p => !foundIds.includes(p.toString()));

    if (missingIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'One or more participants not found',
        missing: missingIds
      });
    }

    // Create group chat
    const chat = new Chat({
      type: 'group',
      name,
      description,
      createdBy: req.userId,
      participants: [
        { user: req.userId, role: 'admin' },
        ...uniqueParticipants.map(p => ({ user: p, role: 'member' }))
      ]
    });

    await chat.save();
    await chat.populate('participants.user', 'name email avatar status');

    // Create notifications for all participants
    await Promise.all(
      uniqueParticipants.map(participantId =>
        Notification.createGroupInviteNotification({
          group: chat,
          invitedUser: participantId,
          fromUser: req.user
        })
      )
    );

    res.status(201).json({
      success: true,
      data: chat,
      message: 'Group created successfully'
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});


// Update group settings
router.put('/:chatId/settings', auth, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      'participants.user': req.userId,
      type: 'group'
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is admin
    const participant = chat.participants.find(p => p.user.toString() === req.userId.toString());
    if (!participant || participant.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only group admins can update settings'
      });
    }

    const { name, description, settings } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (settings) updateData.settings = { ...chat.settings, ...settings };

    const updatedChat = await Chat.findByIdAndUpdate(
      req.params.chatId,
      updateData,
      { new: true, runValidators: true }
    ).populate('participants.user', 'name email avatar status');

    res.json({
      success: true,
      data: updatedChat,
      message: 'Group settings updated successfully'
    });
  } catch (error) {
    console.error('Update group settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Add participant to group
router.post('/:chatId/participants', auth, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const chat = await Chat.findOne({
      _id: req.params.chatId,
      'participants.user': req.userId,
      type: 'group'
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is admin or has permission to invite
    const participant = chat.participants.find(p => p.user.toString() === req.userId.toString());
    if (!participant || (participant.role !== 'admin' && !chat.settings.allowMembersToInvite)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to add participants'
      });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Add participant
    await chat.addParticipant(userId);

    // Create notification
    await Notification.createGroupInviteNotification({
      group: chat,
      invitedUser: userId,
      fromUser: req.user
    });

    const updatedChat = await Chat.findById(req.params.chatId)
      .populate('participants.user', 'name email avatar status');

    res.json({
      success: true,
      data: updatedChat,
      message: 'Participant added successfully'
    });
  } catch (error) {
    console.error('Add participant error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Remove participant from group
router.delete('/:chatId/participants/:userId', auth, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      'participants.user': req.userId,
      type: 'group'
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is admin
    const participant = chat.participants.find(p => p.user.toString() === req.userId.toString());
    if (!participant || participant.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only group admins can remove participants'
      });
    }

    // Remove participant
    await chat.removeParticipant(req.params.userId);

    // Create notification
    await Notification.createGroupRemovalNotification({
      group: chat,
      removedUser: req.params.userId,
      fromUser: req.user
    });

    const updatedChat = await Chat.findById(req.params.chatId)
      .populate('participants.user', 'name email avatar status');

    res.json({
      success: true,
      data: updatedChat,
      message: 'Participant removed successfully'
    });
  } catch (error) {
    console.error('Remove participant error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Leave group
router.post('/:chatId/leave', auth, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      'participants.user': req.userId,
      type: 'group'
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is the only admin
    const adminCount = chat.participants.filter(p => p.role === 'admin').length;
    const userParticipant = chat.participants.find(p => p.user.toString() === req.userId.toString());
    
    if (userParticipant.role === 'admin' && adminCount === 1) {
      return res.status(400).json({
        success: false,
        message: 'Cannot leave group as the only admin. Transfer admin role or delete the group.'
      });
    }

    // Remove user from group
    await chat.removeParticipant(req.userId);

    res.json({
      success: true,
      message: 'Left group successfully'
    });
  } catch (error) {
    console.error('Leave group error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Archive chat
router.post('/:chatId/archive', auth, async (req, res) => {
  try {
    const chat = await Chat.findOneAndUpdate(
      {
        _id: req.params.chatId,
        'participants.user': req.userId,
        isDeleted: false
      },
      { isArchived: true },
      { new: true }
    );

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found'
      });
    }

    res.json({
      success: true,
      message: 'Chat archived successfully'
    });
  } catch (error) {
    console.error('Archive chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Unarchive chat
router.post('/:chatId/unarchive', auth, async (req, res) => {
  try {
    const chat = await Chat.findOneAndUpdate(
      {
        _id: req.params.chatId,
        'participants.user': req.userId,
        isArchived: true
      },
      { isArchived: false },
      { new: true }
    );

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found'
      });
    }

    res.json({
      success: true,
      message: 'Chat unarchived successfully'
    });
  } catch (error) {
    console.error('Unarchive chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
