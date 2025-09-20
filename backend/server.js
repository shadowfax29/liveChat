const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Socket.IO setup
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Import models
const User = require('./models/User');
const Chat = require('./models/Chat');
const Message = require('./models/Message');
const Notification = require('./models/Notification');

// Import routes
const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const userRoutes = require('./routes/user');
const messageRoutes = require('./routes/message');
const notificationRoutes = require('./routes/notification');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/user', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);

// Socket.IO authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return next(new Error('User not found'));
    }

    socket.userId = user._id.toString();
    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
});

// Store online users
const onlineUsers = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User ${socket.user.name} connected`);

  // Add user to online users
  onlineUsers.set(socket.userId, {
    ...socket.user.toObject(),
    status: 'online',
    socketId: socket.id
  });

  // Notify others that user is online
  socket.broadcast.emit('user_online', {
    ...socket.user.toObject(),
    status: 'online'
  });

  // Send current user their authentication status
  socket.emit('authenticated', {
    ...socket.user.toObject(),
    status: 'online'
  });

  // Send online users list
  socket.emit('online_users', Array.from(onlineUsers.values()));

  // Handle sending messages
  socket.on('send_message', async (data) => {
    try {
      const { chatId, content, type, replyTo, attachments } = data;

      // Create new message
      const message = new Message({
        content,
        type: type || 'text',
        sender: socket.userId,
        chat: chatId,
        replyTo,
        attachments: attachments || []
      });

      await message.save();

      // Populate sender information
      await message.populate('sender', 'name email avatar status');

      // Update chat's last message
      await Chat.findByIdAndUpdate(chatId, {
        lastMessage: message._id,
        updatedAt: new Date()
      });

      // Emit message to all users in the chat
      const chat = await Chat.findById(chatId).populate('participants.user');
      if (chat) {
        chat.participants.forEach(participant => {
          const userSocket = Array.from(onlineUsers.values())
            .find(user => user._id.toString() === participant.user._id.toString());
          
          if (userSocket) {
            io.to(userSocket.socketId).emit('message_received', message);
          }
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle typing indicators
  socket.on('start_typing', (data) => {
    socket.to(data.chatId).emit('typing', {
      userId: socket.userId,
      user: socket.user,
      chatId: data.chatId,
      timestamp: new Date()
    });
  });

  socket.on('stop_typing', (data) => {
    socket.to(data.chatId).emit('stop_typing', {
      userId: socket.userId,
      chatId: data.chatId
    });
  });

  // Handle read receipts
  socket.on('mark_as_read', async (data) => {
    try {
      const { messageId, chatId } = data;

      // Update message read status
      await Message.findByIdAndUpdate(messageId, {
        $addToSet: { readBy: { user: socket.userId, readAt: new Date() } }
      });

      // Notify sender
      socket.broadcast.emit('message_read', {
        messageId,
        userId: socket.userId,
        chatId
      });
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  });

  // Handle reactions
  socket.on('add_reaction', async (data) => {
    try {
      const { messageId, emoji } = data;

      const message = await Message.findById(messageId);
      if (!message) return;

      // Check if user already reacted with this emoji
      const existingReaction = message.reactions.find(
        r => r.user.toString() === socket.userId && r.emoji === emoji
      );

      if (existingReaction) {
        // Remove existing reaction
        message.reactions = message.reactions.filter(
          r => !(r.user.toString() === socket.userId && r.emoji === emoji)
        );
      } else {
        // Add new reaction
        message.reactions.push({
          user: socket.userId,
          emoji,
          timestamp: new Date()
        });
      }

      await message.save();
      await message.populate('reactions.user', 'name');

      // Emit reaction update
      io.emit('reaction_updated', {
        messageId,
        reactions: message.reactions
      });
    } catch (error) {
      console.error('Error handling reaction:', error);
    }
  });

  // Handle group creation
  socket.on('create_group', async (data) => {
    try {
      const { name, description, participants } = data;

      // Create new group chat
      const chat = new Chat({
        type: 'group',
        name,
        description,
        createdBy: socket.userId,
        participants: [
          { user: socket.userId, role: 'admin' },
          ...participants.map(p => ({ user: p, role: 'member' }))
        ]
      });

      await chat.save();
      await chat.populate('participants.user', 'name email avatar status');

      // Notify all participants
      chat.participants.forEach(participant => {
        const userSocket = Array.from(onlineUsers.values())
          .find(user => user._id.toString() === participant.user._id.toString());
        
        if (userSocket) {
          io.to(userSocket.socketId).emit('group_created', chat);
        }
      });
    } catch (error) {
      console.error('Error creating group:', error);
      socket.emit('error', { message: 'Failed to create group' });
    }
  });

  // Handle user status changes
  socket.on('user_away', () => {
    const user = onlineUsers.get(socket.userId);
    if (user) {
      user.status = 'away';
      onlineUsers.set(socket.userId, user);
      socket.broadcast.emit('user_away', user);
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`User ${socket.user.name} disconnected`);
    
    const user = onlineUsers.get(socket.userId);
    if (user) {
      user.status = 'offline';
      user.lastSeen = new Date();
      onlineUsers.set(socket.userId, user);
      
      // Notify others that user is offline
      socket.broadcast.emit('user_offline', user);
      
      // Remove from online users after a delay
      setTimeout(() => {
        onlineUsers.delete(socket.userId);
      }, 30000); // 30 seconds delay
    }
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
