import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

import { io, Socket } from 'socket.io-client';

import { SocketEvents, User, ChatMessage, TypingIndicator, ChatNotification, MessageReaction } from '@/types/chat';

import { useAuth } from './AuthContext';

interface SocketContextType {

  socket: Socket | null;

  isConnected: boolean;

  currentUser: User | null;

  onlineUsers: User[];

  typingUsers: TypingIndicator[];

  notifications: ChatNotification[];

  messages: ChatMessage[];

  connect: (token: string) => void;

  disconnect: () => void;

  sendMessage: (chatId: string, content: string, type: string, replyTo?: string, attachments?: any[]) => void;

  startTyping: (chatId: string) => void;

  stopTyping: (chatId: string) => void;

  markAsRead: (messageId: string, chatId: string) => void;

  addReaction: (messageId: string, emoji: string) => void;

  removeReaction: (messageId: string, emoji: string) => void;

  createGroup: (name: string, description: string, participants: string[]) => void;

  joinGroup: (groupId: string) => void;

  leaveGroup: (groupId: string) => void;

  clearMessages: () => void;

}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: ReactNode;
}export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {

  const [socket, setSocket] = useState<Socket | null>(null);

  const [isConnected, setIsConnected] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);

  const [typingUsers, setTypingUsers] = useState<TypingIndicator[]>([]);

  const [notifications, setNotifications] = useState<ChatNotification[]>([]);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    // Load messages from localStorage on initialization
    try {
      const savedMessages = localStorage.getItem('chat_messages');
      return savedMessages ? JSON.parse(savedMessages) : [];
    } catch (error) {
      console.warn('Failed to load messages from localStorage:', error);
      return [];
    }
  });  const { isAuthenticated } = useAuth();

  // Debug effect to track messages changes and save to localStorage
  useEffect(() => {
    console.log('Messages array updated:', messages.length, 'messages');
    
    // Save messages to localStorage
    try {
      localStorage.setItem('chat_messages', JSON.stringify(messages));
      console.log('💾 Messages saved to localStorage');
    } catch (error) {
      console.warn('Failed to save messages to localStorage:', error);
    }
  }, [messages]);



  // Auto-connect when user is authenticated

  useEffect(() => {

    const token = localStorage.getItem('auth_token');

    if (isAuthenticated && token && !socket) {

      connect(token);

    } else if (!isAuthenticated && socket) {

      disconnect();

    }

  }, [isAuthenticated, socket]);

  const connect = (token: string) => {
    if (socket) {
      socket.disconnect();
    }

    const newSocket = io('http://localhost:3001', {
      auth: {
        token,
      },
      transports: ['websocket'],
    });

    // Connection events
    newSocket.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Disconnected from server, reason:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts');
    });

    // Debug: Log all events
    newSocket.onAny((eventName, ...args) => {
      console.log('Socket event received:', eventName, args);
    });

    // Listen for common message events with different names
    newSocket.on('message', (message: any) => {
      console.log('Received "message" event:', message);
    });

    newSocket.on('new_message', (message: any) => {
      console.log('Received "new_message" event:', message);
    });

    newSocket.on('message_sent', (message: any) => {
      console.log('Received "message_sent" event:', message);
    });

    newSocket.on('authenticated', (user: User) => {
      console.log('Authenticated:', user);
      setCurrentUser(user);
    });

    newSocket.on('auth_error', (error: any) => {
      console.error('Authentication error:', error);
    });

    // User presence events
    newSocket.on('user_online', (user: User) => {
      setOnlineUsers(prev => {
        const exists = prev.find(u => u.id === user.id);
        if (exists) {
          return prev.map(u => u.id === user.id ? { ...u, status: 'online' } : u);
        }
        return [...prev, user];
      });
    });

    newSocket.on('user_offline', (user: User) => {
      setOnlineUsers(prev => 
        prev.map(u => u.id === user.id ? { ...u, status: 'offline', lastSeen: new Date() } : u)
      );
    });

    newSocket.on('user_away', (user: User) => {
      setOnlineUsers(prev => 
        prev.map(u => u.id === user.id ? { ...u, status: 'away' } : u)
      );
    });

    // Typing events
    newSocket.on('typing', (data: TypingIndicator) => {
      setTypingUsers(prev => {
        const exists = prev.find(t => t.userId === data.userId && t.chatId === data.chatId);
        if (exists) {
          return prev.map(t => 
            t.userId === data.userId && t.chatId === data.chatId 
              ? { ...t, timestamp: data.timestamp }
              : t
          );
        }
        return [...prev, data];
      });

      // Remove typing indicator after 3 seconds
      setTimeout(() => {
        setTypingUsers(prev => 
          prev.filter(t => !(t.userId === data.userId && t.chatId === data.chatId))
        );
      }, 3000);
    });    // Message events

    newSocket.on('message_received', (message: any) => {

      console.log('Message received:', message);

      // Transform the message to match ChatMessage interface

      const transformedMessage: ChatMessage = {

        ...message,

        id: message.id || message._id || `msg-${Date.now()}`,

        chatId: message.chat || message.chatId, // Handle both field names

        senderId: message.sender?.id || message.sender?._id || message.senderId,

        timestamp: message.timestamp || message.createdAt || new Date().toISOString(),

        reactions: message.reactions || [],

        readBy: message.readBy || [],

        attachments: message.attachments || []

      };

      console.log('Transformed message:', transformedMessage);

      setMessages(prev => {

        console.log('Previous messages:', prev.length);

        const newMessages = [...prev, transformedMessage];

        // Keep only the last 1000 messages to prevent localStorage from growing too large
        const limitedMessages = newMessages.slice(-1000);

        console.log('New messages array:', limitedMessages.length, 'messages');

        return limitedMessages;

      });

    });



    newSocket.on('message_updated', (updatedMessage: ChatMessage) => {

      setMessages(prev => 

        prev.map(msg => msg.id === updatedMessage.id ? updatedMessage : msg)

      );

    });



    newSocket.on('message_deleted', (messageId: string) => {

      setMessages(prev => prev.filter(msg => msg.id !== messageId));

    });



    // Notification events

    newSocket.on('notification', (notification: ChatNotification) => {

      setNotifications(prev => [notification, ...prev]);

    });

    // Error handling
    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    setSocket(newSocket);
  };

  const disconnect = () => {
    if (socket) {
      console.log('Disconnecting socket (keeping messages in localStorage)');
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
      setCurrentUser(null);

      setOnlineUsers([]);

      setTypingUsers([]);

      // Don't clear messages - they're persisted in localStorage
      // setMessages([]);
    }
  };

  const sendMessage = (chatId: string, content: string, type: string, replyTo?: string, attachments?: any[]) => {
    console.log('sendMessage called:', { chatId, content, type, isConnected, hasSocket: !!socket });
    if (socket && isConnected) {
      console.log('Emitting send_message event');
      socket.emit('send_message', {
        chatId,
        content,
        type,
        replyTo,
        attachments,
      });
    } else {
      console.log('Cannot send message - socket not connected');
    }
  };

  const startTyping = (chatId: string) => {
    if (socket && isConnected) {
      socket.emit('start_typing', { chatId });
    }
  };

  const stopTyping = (chatId: string) => {
    if (socket && isConnected) {
      socket.emit('stop_typing', { chatId });
    }
  };

  const markAsRead = (messageId: string, chatId: string) => {
    if (socket && isConnected) {
      socket.emit('mark_as_read', { messageId, chatId });
    }
  };

  const addReaction = (messageId: string, emoji: string) => {
    if (socket && isConnected) {
      socket.emit('add_reaction', { messageId, emoji });
    }
  };

  const removeReaction = (messageId: string, emoji: string) => {
    if (socket && isConnected) {
      socket.emit('remove_reaction', { messageId, emoji });
    }
  };

  const createGroup = (name: string, description: string, participants: string[]) => {
    if (socket && isConnected) {
      socket.emit('create_group', { name, description, participants });
    }
  };

  const joinGroup = (groupId: string) => {
    if (socket && isConnected) {
      socket.emit('join_group', { groupId });
    }
  };

  const leaveGroup = (groupId: string) => {
    if (socket && isConnected) {
      socket.emit('leave_group', { groupId });
    }
  };

  const clearMessages = () => {
    setMessages([]);
    localStorage.removeItem('chat_messages');
    console.log('🗑️ Messages cleared from memory and localStorage');
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  const value: SocketContextType = {
    socket,
    isConnected,
    currentUser,
    onlineUsers,

    typingUsers,

    notifications,

    messages,
    connect,
    disconnect,
    sendMessage,
    startTyping,
    stopTyping,
    markAsRead,
    addReaction,
    removeReaction,
    createGroup,
    joinGroup,
    leaveGroup,
    clearMessages,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = (): SocketContextType => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
