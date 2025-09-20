# Chat Backend

Real-time chat application backend built with Node.js, Express, Socket.IO, and MongoDB.

## Features

- Real-time messaging with WebSocket
- User authentication and authorization
- Direct and group chat support
- Message reactions and read receipts
- Typing indicators
- File and image sharing
- User presence tracking
- Push notifications
- Message search and history

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

## Installation

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Update the `.env` file with your configuration:
```env
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your-super-secret-jwt-key
CLIENT_URL=http://localhost:5173
```

5. Start MongoDB service

6. Run the server:
```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/password` - Change password
- `POST /api/auth/logout` - Logout

### Chat
- `GET /api/chat` - Get user's chats
- `GET /api/chat/:chatId` - Get specific chat
- `POST /api/chat/direct` - Create direct chat
- `POST /api/chat/group` - Create group chat
- `PUT /api/chat/:chatId/settings` - Update group settings
- `POST /api/chat/:chatId/participants` - Add participant
- `DELETE /api/chat/:chatId/participants/:userId` - Remove participant
- `POST /api/chat/:chatId/leave` - Leave group
- `POST /api/chat/:chatId/archive` - Archive chat
- `POST /api/chat/:chatId/unarchive` - Unarchive chat

### User
- `GET /api/user/search` - Search users
- `GET /api/user/online` - Get online users
- `GET /api/user/:userId` - Get user by ID
- `PUT /api/user/status` - Update user status
- `GET /api/user/suggestions` - Get user suggestions
- `POST /api/user/:userId/block` - Block user
- `DELETE /api/user/:userId/block` - Unblock user
- `GET /api/user/blocked/list` - Get blocked users

## Socket.IO Events

### Client to Server
- `authenticate` - Authenticate user
- `send_message` - Send message
- `start_typing` - Start typing indicator
- `stop_typing` - Stop typing indicator
- `mark_as_read` - Mark message as read
- `add_reaction` - Add message reaction
- `remove_reaction` - Remove message reaction
- `create_group` - Create group
- `join_group` - Join group
- `leave_group` - Leave group
- `user_away` - Set user status to away

### Server to Client
- `authenticated` - Authentication successful
- `message_received` - New message received
- `message_edited` - Message edited
- `message_deleted` - Message deleted
- `typing` - User typing indicator
- `stop_typing` - Stop typing indicator
- `message_read` - Message read receipt
- `reaction_updated` - Message reaction updated
- `group_created` - Group created
- `group_updated` - Group updated
- `user_online` - User came online
- `user_offline` - User went offline
- `user_away` - User status changed to away
- `notification` - New notification
- `error` - Error occurred

## Database Schema

### User
- name, email, password
- avatar, status, lastSeen
- role, preferences
- blockedUsers

### Chat
- type (direct/group)
- name, description, avatar
- participants, settings
- lastMessage, createdBy
- isArchived, isDeleted

### Message
- content, type
- sender, chat
- replyTo, attachments
- reactions, readBy
- editedAt, deletedAt
- isEdited, isDeleted

### Notification
- type, title, message
- user, chat, message
- fromUser, isRead
- readAt, metadata

## Security Features

- JWT authentication
- Password hashing with bcrypt
- Rate limiting
- CORS protection
- Input validation
- File upload restrictions

## Development

The server uses nodemon for development with auto-restart on file changes.

```bash
npm run dev
```

## Testing

Run tests with Jest:

```bash
npm test
```

## Deployment

1. Set NODE_ENV=production
2. Use a production MongoDB instance
3. Set secure JWT_SECRET
4. Configure proper CORS origins
5. Use a reverse proxy (nginx)
6. Enable HTTPS
7. Set up monitoring and logging
