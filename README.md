# Chat ONN - Real-time Chat Application

A modern, real-time chat application built with React, TypeScript, Node.js, and Socket.IO. Features a beautiful UI with Hero UI components, real-time messaging, group chats, file sharing, and more.

## 🚀 Features

### Core Features
- **Real-time Messaging**: Instant message delivery using WebSocket technology
- **1-to-1 & Group Chats**: Support for both direct conversations and group discussions
- **User Presence**: Online/offline status with last seen timestamps
- **Message Actions**: Copy, edit, forward, delete, and react to messages
- **File Sharing**: Upload and share images, documents, and other files
- **Typing Indicators**: See when someone is typing in real-time
- **Read Receipts**: Track message delivery and read status
- **Message Search**: Search through chat history by content, user, or media
- **Notifications**: Integrated notification system for mentions and updates

### UI/UX Features
- **Modern Design**: Clean, responsive interface with Hero UI components
- **Dark/Light Mode**: Automatic theme switching support
- **Smooth Animations**: Framer Motion animations for better user experience
- **Mobile Responsive**: Works seamlessly on desktop and mobile devices
- **Accessibility**: Built with accessibility best practices

### Technical Features
- **TypeScript**: Full type safety throughout the application
- **Real-time Sync**: WebSocket-based real-time communication
- **Authentication**: JWT-based secure authentication
- **Database**: MongoDB with Mongoose ODM
- **File Upload**: Secure file upload and storage
- **Search**: Full-text search across messages and users
- **Scalable Architecture**: Modular, maintainable codebase

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **TailwindCSS** - Styling
- **Hero UI** - Component library
- **Framer Motion** - Animations
- **React Hook Form** - Form handling
- **Zod** - Schema validation
- **Socket.IO Client** - Real-time communication
- **Date-fns** - Date manipulation
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Socket.IO** - Real-time communication
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **CORS** - Cross-origin resource sharing

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Frontend Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd traechat/chat
```

2. **Install dependencies**
```bash
npm install
```

3. **Install additional dependencies** (if not already installed)
```bash
npm install socket.io-client date-fns react-hook-form @hookform/resolvers zod lucide-react @types/lucide-react
```

4. **Start the development server**
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Backend Setup

1. **Navigate to backend directory**
```bash
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Create environment file**
```bash
cp .env.example .env
```

4. **Configure environment variables**
```env
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your-super-secret-jwt-key
CLIENT_URL=http://localhost:5173
```

5. **Start MongoDB service**

6. **Start the backend server**
```bash
# Development
npm run dev

# Production
npm start
```

The backend will be available at `http://localhost:3001`

## 🏗️ Project Structure

```
chat/
├── src/
│   ├── components/
│   │   ├── auth/           # Authentication components
│   │   │   ├── AuthPage.tsx
│   │   │   ├── LoginForm.tsx
│   │   │   └── SignupForm.tsx
│   │   ├── chat/           # Chat components
│   │   │   ├── ChatSidebar.tsx
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── MessageList.tsx
│   │   │   ├── Message.tsx
│   │   │   ├── MessageInput.tsx
│   │   │   ├── MessageActions.tsx
│   │   │   ├── MessageReactions.tsx
│   │   │   ├── TypingIndicator.tsx
│   │   │   ├── ConversationList.tsx
│   │   │   ├── NotificationsPanel.tsx
│   │   │   ├── CreateGroupModal.tsx
│   │   │   └── SearchModal.tsx
│   │   └── icons.tsx       # Icon components
│   ├── contexts/           # React contexts
│   │   ├── AuthContext.tsx
│   │   └── SocketContext.tsx
│   ├── layouts/            # Layout components
│   │   ├── default.tsx
│   │   └── ChatLayout.tsx
│   ├── pages/              # Page components
│   │   ├── index.tsx
│   │   ├── about.tsx
│   │   ├── blog.tsx
│   │   ├── docs.tsx
│   │   ├── pricing.tsx
│   │   └── ChatPage.tsx
│   ├── types/              # TypeScript types
│   │   ├── index.ts
│   │   └── chat.ts
│   ├── styles/             # Global styles
│   │   └── globals.css
│   ├── App.tsx
│   ├── main.tsx
│   └── provider.tsx
├── backend/
│   ├── models/             # Database models
│   │   ├── User.js
│   │   ├── Chat.js
│   │   ├── Message.js
│   │   └── Notification.js
│   ├── routes/             # API routes
│   │   ├── auth.js
│   │   ├── chat.js
│   │   └── user.js
│   ├── middleware/         # Custom middleware
│   │   └── auth.js
│   ├── server.js           # Main server file
│   ├── package.json
│   └── README.md
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## 🔧 Configuration

### Environment Variables

#### Frontend (.env)
```env
VITE_SOCKET_URL=http://localhost:3001
VITE_API_URL=http://localhost:3001/api
```

#### Backend (.env)
```env
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your-super-secret-jwt-key
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads
```

## 🚀 Usage

### Getting Started

1. **Start both frontend and backend servers**
2. **Open the application** in your browser
3. **Create an account** or login with existing credentials
4. **Start chatting** with other users or create groups

### Key Features Usage

#### Creating a Group
1. Click the "+" button in the chat sidebar
2. Enter group name and description
3. Select participants from the user list
4. Click "Create Group"

#### Sending Messages
1. Select a chat from the sidebar
2. Type your message in the input field
3. Press Enter or click the send button
4. Use emoji picker for reactions
5. Attach files using the paperclip icon

#### Searching
1. Click on the search bar in the sidebar
2. Type your search query
3. Filter results by type (All, Messages, Users, Groups)
4. Click on results to navigate

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/logout` - Logout

### Chat
- `GET /api/chat` - Get user's chats
- `POST /api/chat/direct` - Create direct chat
- `POST /api/chat/group` - Create group chat
- `PUT /api/chat/:id/settings` - Update group settings

### User
- `GET /api/user/search` - Search users
- `GET /api/user/online` - Get online users
- `PUT /api/user/status` - Update status

## 🔌 Socket.IO Events

### Client to Server
- `authenticate` - Authenticate user
- `send_message` - Send message
- `start_typing` - Start typing
- `stop_typing` - Stop typing
- `mark_as_read` - Mark as read
- `add_reaction` - Add reaction

### Server to Client
- `authenticated` - Authentication success
- `message_received` - New message
- `typing` - User typing
- `user_online` - User online
- `user_offline` - User offline
- `notification` - New notification

## 🎨 Customization

### Theming
The application uses TailwindCSS with Hero UI components. You can customize the theme by:

1. **Modifying Tailwind config** in `tailwind.config.js`
2. **Updating color schemes** in component files
3. **Adding custom CSS** in `src/styles/globals.css`

### Adding New Features
1. **Create new components** in appropriate directories
2. **Add TypeScript types** in `src/types/`
3. **Update contexts** for state management
4. **Add API routes** in backend
5. **Update Socket.IO events** for real-time features

## 🧪 Testing

### Frontend Testing
```bash
npm run test
```

### Backend Testing
```bash
cd backend
npm test
```

## 🚀 Deployment

### Frontend Deployment
1. **Build the application**
```bash
npm run build
```

2. **Deploy to your preferred platform** (Vercel, Netlify, etc.)

### Backend Deployment
1. **Set production environment variables**
2. **Use a production MongoDB instance**
3. **Deploy to your preferred platform** (Heroku, AWS, etc.)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code comments

## 🔮 Future Enhancements

- [ ] Voice and video calling
- [ ] Message encryption
- [ ] Push notifications
- [ ] Message scheduling
- [ ] Chat bots integration
- [ ] Advanced file sharing
- [ ] Message translation
- [ ] Chat analytics
- [ ] Multi-language support
- [ ] Mobile app (React Native)

---

Built with ❤️ using React, TypeScript, and modern web technologies.