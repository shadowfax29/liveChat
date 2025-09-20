const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Search users
router.get('/search', auth, async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters long'
      });
    }

    const searchRegex = new RegExp(q.trim(), 'i');
    
    const users = await User.find({
      _id: { $ne: req.userId }, // Exclude current user
      isActive: true,
      $or: [
        { name: searchRegex },
        { email: searchRegex }
      ]
    })
    .select('name email avatar status lastSeen')
    .limit(parseInt(limit));

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get online users
router.get('/online', auth, async (req, res) => {
  try {
    const users = await User.find({
      _id: { $ne: req.userId },
      status: 'online',
      isActive: true
    })
    .select('name email avatar status lastSeen')
    .sort({ lastSeen: -1 });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Get online users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user suggestions (people you may know) - MOVED BEFORE /:userId
router.get('/suggestions', auth, async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // This is a simplified version - in a real app, you'd implement
    // more sophisticated suggestion algorithms based on mutual connections,
    // shared groups, etc.
    
    const users = await User.find({
      _id: { $ne: req.userId },
      isActive: true
    })
    .select('name email avatar status')
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

    // Add mock mutual connections count
    const usersWithMutuals = users.map(user => ({
      ...user.toObject(),
      mutualConnections: Math.floor(Math.random() * 20) + 1
    }));

    res.json({
      success: true,
      data: usersWithMutuals
    });
  } catch (error) {
    console.error('Get user suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get blocked users - MOVED BEFORE /:userId
router.get('/blocked/list', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate('blockedUsers', 'name email avatar');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user.blockedUsers || []
    });
  } catch (error) {
    console.error('Get blocked users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update user status
router.put('/status', auth, async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['online', 'offline', 'away'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be online, offline, or away'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { 
        status,
        lastSeen: new Date()
      },
      { new: true }
    ).select('name email avatar status lastSeen');

    res.json({
      success: true,
      data: user,
      message: 'Status updated successfully'
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user by ID - MOVED AFTER specific routes
router.get('/:userId', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .select('name email avatar status lastSeen role');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Block user
router.post('/:userId/block', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Add to blocked users list
    if (!user.blockedUsers) {
      user.blockedUsers = [];
    }

    if (!user.blockedUsers.includes(req.params.userId)) {
      user.blockedUsers.push(req.params.userId);
      await user.save();
    }

    res.json({
      success: true,
      message: 'User blocked successfully'
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Unblock user
router.delete('/:userId/block', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Remove from blocked users list
    if (user.blockedUsers) {
      user.blockedUsers = user.blockedUsers.filter(
        id => id.toString() !== req.params.userId
      );
      await user.save();
    }

    res.json({
      success: true,
      message: 'User unblocked successfully'
    });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});



module.exports = router;
