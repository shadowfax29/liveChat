import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Phone, Video, MoreVertical, Paperclip, Smile, Mic, Send, Info } from 'lucide-react';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import { GroupInfoModal } from './GroupInfoModal';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';

import { chatAPI, messageAPI } from '@/services/api';
import { ChatRoom } from '@/types/chat';

interface ChatWindowProps {
  chatId: string | null;
}
export const ChatWindow: React.FC<ChatWindowProps> = ({ chatId }) => {

  const { user } = useAuth();

  const { typingUsers, sendMessage, startTyping, stopTyping } = useSocket();

  const [currentChat, setCurrentChat] = useState<ChatRoom | null>(null);

  const [isTyping, setIsTyping] = useState(false);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [showGroupInfo, setShowGroupInfo] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);



  // Load chat data when chatId changes

  useEffect(() => {

    const loadChat = async () => {

      if (!chatId) {

        setCurrentChat(null);

        setLoading(false);

        return;

      }



      try {

        setLoading(true);

        setError(null);

        const chat = await chatAPI.getChat(chatId);

        setCurrentChat(chat);

      } catch (err) {

        console.error('Error loading chat:', err);

        setError('Failed to load chat');

      } finally {

        setLoading(false);

      }

    };



    loadChat();

  }, [chatId]);



  // Auto-scroll to bottom when new messages arrive

  useEffect(() => {

    if (currentChat?.lastMessage) {

      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

    }

  }, [currentChat?.lastMessage]);

  // Show loading state
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white dark:bg-gray-800">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-white dark:bg-gray-800 text-center p-8">
        <p className="text-red-500 dark:text-red-400 mb-2">Error loading chat</p>
        <p className="text-gray-500 dark:text-gray-400 text-sm">{error}</p>
      </div>
    );
  }

  // Show empty state when no chat is selected
  if (!currentChat) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-white dark:bg-gray-800 text-center p-8">
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          Select a conversation
        </h3>
        <p className="text-gray-500 dark:text-gray-400">
          Choose a conversation from the sidebar to start chatting
        </p>
      </div>
    );
  }

  const otherParticipant = currentChat.participants?.find(p => {
    const participantId = p.user?.id || p.user?._id;
    const currentUserId = user?.id || user?._id;
    return participantId !== currentUserId;
  });
  const displayName = currentChat.type === 'group' ? currentChat.name : otherParticipant?.user?.name;
  const displayAvatar = currentChat.type === 'group' ? currentChat.avatar : otherParticipant?.user?.avatar;
  const isOnline = otherParticipant?.user?.status === 'online';

  const getLastSeenText = (lastSeen?: Date) => {
    if (!lastSeen) return '';
    return `Last seen ${format(lastSeen, 'MMM d, h:mm a')}`;
  };

  const handleSendMessage = async (content: string, type: string = 'text', replyTo?: string, attachments?: any[]) => {
    if (!currentChat) return;
    
    if (content.trim() || attachments?.length) {
      const chatId = currentChat.id || currentChat._id;
      console.log('Sending message to chatId:', chatId, 'content:', content);
      
      // Send via socket (primary method)
      sendMessage(chatId, content, type, replyTo, attachments);
      
      // TODO: Enable database storage when backend API is implemented
      // For now, we rely on socket-based messaging which works perfectly
      console.log('📤 Message sent via socket (database storage will be added when backend API is ready)');
    }
  };

  const handleTypingStart = () => {
    if (!currentChat || isTyping) return;
    
    const chatId = currentChat.id || currentChat._id;
    setIsTyping(true);
    startTyping(chatId);
  };

  const handleTypingStop = () => {
    if (!currentChat || !isTyping) return;
    
    const chatId = currentChat.id || currentChat._id;
    setIsTyping(false);
    stopTyping(chatId);
  };
  const Captitalise=(name:string)=>{
    return name?.charAt(0).toUpperCase() + name?.slice(1);
  }

  // Check if user is typing in current chat

  const currentTypingUsers = currentChat ? typingUsers.filter(t => t.chatId === (currentChat.id || currentChat._id)) : [];

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Chat Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
      >
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="w-10 h-10 bg-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              <span className="text-white font-medium">
                {displayName?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
            {isOnline && (
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
            )}
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {Captitalise(displayName)}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isOnline ? 'Online' : getLastSeenText(otherParticipant?.user?.lastSeen)}
            </p>
          </div>
        </div>

        {/* Group Info Button */}
        {currentChat?.type === 'group' && (
          <button
            onClick={() => setShowGroupInfo(true)}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Info className="w-5 h-5" />
          </button>
        )}
      </motion.div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Date Separator */}
        <div className="flex items-center justify-center">
          <div className="bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Today {format(new Date(), 'h:mm a')}
            </span>
          </div>
        </div>

        {/* Messages */}
        <MessageList chatId={currentChat.id || currentChat._id} />

        {/* Typing Indicator */}
        <AnimatePresence>
          {currentTypingUsers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <TypingIndicator users={currentTypingUsers} />
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
      >
        <MessageInput
          onSendMessage={handleSendMessage}
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
          placeholder="Type a message here..."
        />
      </motion.div>

      {/* Group Info Modal */}
      {currentChat && (
        <GroupInfoModal
          isOpen={showGroupInfo}
          onClose={() => setShowGroupInfo(false)}
          group={currentChat}
          onGroupUpdated={(updatedGroup) => setCurrentChat(updatedGroup)}
        />
      )}
    </div>
  );
};
