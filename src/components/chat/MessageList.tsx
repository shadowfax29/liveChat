import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Message } from './Message';
import { ChatMessage } from '@/types/chat';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { messageAPI } from '@/services/api';

interface MessageListProps {
  chatId: string;
}

export const MessageList: React.FC<MessageListProps> = ({ chatId }) => {

  const { user } = useAuth();

  const { messages: socketMessages, isConnected, socket } = useSocket();
  
  // Debug socket state
  console.log('Socket state in MessageList:', { isConnected, hasSocket: !!socket, messagesCount: socketMessages?.length });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readMessages, setReadMessages] = useState<Set<string>>(new Set());

  // Function to mark message as read
  const markMessageAsRead = async (messageId: string) => {
    if (readMessages.has(messageId)) return;
    
    try {
      await messageAPI.markAsRead(messageId);
      setReadMessages(prev => new Set([...prev, messageId]));
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  };

  // Debug effect to track socket messages changes
  useEffect(() => {
    console.log('Socket messages changed in MessageList:', socketMessages);
  }, [socketMessages]);

  // Load messages for the current chat
  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setLoading(false);
      return;
    }
  
    const loadMessages = async () => {
      try {
        setLoading(true);
        setError(null);
  
        // Step 1: load socket messages
        const socketMsgs = (socketMessages || [])
          .filter(m => m.chatId === chatId)
          .map(m => ({
            ...m,
            timestamp: m.timestamp || m.createdAt || new Date().toISOString(),
            id: m.id || m._id,
          }));
  
        // Step 2: load API messages
        let apiMsgs: ChatMessage[] = [];
        try {
          apiMsgs = await messageAPI.getMessages(chatId);
        } catch (apiErr) {
          console.warn("⚠️ API fetch failed, fallback to socket only:", apiErr);
        }
  
        const apiNormalized = apiMsgs.map(m => ({
          ...m,
          timestamp: m.timestamp || m.createdAt,
          id: m.id || m._id,
        }));
  
        // Step 3: merge + deduplicate
        const merged = [...socketMsgs, ...apiNormalized];
        const unique = Array.from(new Map(merged.map(m => [m.id, m])).values());
  
        // Step 4: sort by timestamp
        unique.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  
        setMessages(unique);
      } catch (err) {
        console.error("❌ Error loading messages:", err);
        setError("Failed to load messages");
      } finally {
        setLoading(false);
      }
    };
  
    loadMessages();
  }, [chatId, socketMessages]);
  

  // Separate effect to handle new socket messages
  useEffect(() => {
    if (!chatId || !socketMessages) return;
    
    console.log('Processing new socket messages for chatId:', chatId);
    const newChatMessages = socketMessages.filter(msg => msg.chatId === chatId);
    
    // Merge with existing messages, avoiding duplicates
    setMessages(prevMessages => {
      const existingIds = new Set(prevMessages.map(msg => msg.id || msg._id));
      const newMessages = newChatMessages
        .filter(msg => !existingIds.has(msg.id || msg._id))
        .map(msg => ({
          ...msg,
          timestamp: msg.timestamp || msg.createdAt || new Date().toISOString(),
          id: msg.id || msg._id
        }));
      
      if (newMessages.length > 0) {
        console.log('Adding new messages:', newMessages);
        return [...prevMessages, ...newMessages].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
      }
      
      return prevMessages;
    });
  }, [socketMessages, chatId]);



  // Group messages by date

  const groupMessagesByDate = (messages: ChatMessage[]) => {

    const groups: { [key: string]: ChatMessage[] } = {};

    

    messages.forEach(message => {

      try {

        // Ensure timestamp is valid

        const timestamp = new Date(message.timestamp);

        

        // Check if the date is valid

        if (isNaN(timestamp.getTime())) {

          console.warn('Invalid timestamp for message:', message);

          // Use current date as fallback

          timestamp.setTime(Date.now());

        }

        

        const date = format(timestamp, 'yyyy-MM-dd');

        if (!groups[date]) {

          groups[date] = [];

        }

        groups[date].push(message);

      } catch (error) {

        console.error('Error processing message timestamp:', error, message);

        // Skip this message or use current date

        const fallbackDate = format(new Date(), 'yyyy-MM-dd');

        if (!groups[fallbackDate]) {

          groups[fallbackDate] = [];

        }

        groups[fallbackDate].push(message);

      }

    });

    

    return groups;

  };

  const messageGroups = groupMessagesByDate(messages);

  const shouldShowAvatar = (currentMessage: ChatMessage, previousMessage: ChatMessage | null) => {
    if (!previousMessage) return true;
    
    // Show avatar if different sender
    if (currentMessage.senderId !== previousMessage.senderId) return true;
    
    // Show avatar if time gap is more than 5 minutes
    try {
      const currentTime = new Date(currentMessage.timestamp).getTime();
      const previousTime = new Date(previousMessage.timestamp).getTime();
      
      // Check if timestamps are valid
      if (isNaN(currentTime) || isNaN(previousTime)) {
        return true; // Show avatar if we can't determine time difference
      }
      
      const timeDiff = currentTime - previousTime;
      return timeDiff > 5 * 60 * 1000; // 5 minutes
    } catch (error) {
      console.warn('Error comparing timestamps:', error);
      return true; // Show avatar on error
    }
  };

  const shouldShowTimestamp = (currentMessage: ChatMessage, nextMessage: ChatMessage | null) => {
    if (!nextMessage) return true;
    
    // Show timestamp if different sender
    if (currentMessage.senderId !== nextMessage.senderId) return true;
    
    // Show timestamp if time gap is more than 2 minutes
    try {
      const currentTime = new Date(currentMessage.timestamp).getTime();
      const nextTime = new Date(nextMessage.timestamp).getTime();
      
      // Check if timestamps are valid
      if (isNaN(currentTime) || isNaN(nextTime)) {
        return true; // Show timestamp if we can't determine time difference
      }
      
      const timeDiff = nextTime - currentTime;
      return timeDiff > 2 * 60 * 1000; // 2 minutes
    } catch (error) {
      console.warn('Error comparing timestamps:', error);
      return true; // Show timestamp on error
    }
  };

  const renderMessageGroup = (date: string, messages: ChatMessage[]) => {
    return (
      <div key={date} className="space-y-1">
        {messages.map((message, index) => {
          const previousMessage = index > 0 ? messages[index - 1] : null;
          const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
          const isOwnMessage = message.sender.id === (user?.id || user?._id);
          const showAvatar = shouldShowAvatar(message, previousMessage);
          const showTimestamp = shouldShowTimestamp(message, nextMessage);
          return (
            <motion.div
              key={message.id || message._id || `msg-${index}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Message
                message={message}
                isOwn={isOwnMessage}
                showAvatar={showAvatar}
                showTimestamp={showTimestamp}
                onMarkAsRead={() => markMessageAsRead(message.id)}
              />
            </motion.div>
          );
        })}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <p className="text-red-500 dark:text-red-400 mb-2">Error loading messages</p>
        <p className="text-gray-500 dark:text-gray-400 text-sm">{error}</p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No messages yet
        </h3>
        <p className="text-gray-500 dark:text-gray-400">
          Start the conversation by sending a message
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {Object.entries(messageGroups).map(([date, messages]) => 
        renderMessageGroup(date, messages)
      )}
    </div>
  );
};
