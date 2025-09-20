import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { MoreVertical, Reply, Edit, Forward, Trash2, Smile } from 'lucide-react';
import { ChatMessage } from '@/types/chat';
import { MessageActions } from './MessageActions';
import { MessageReactions } from './MessageReactions';
import { messageAPI } from '@/services/api';

interface MessageProps {
  message: ChatMessage;
  isOwn: boolean;
  showAvatar: boolean;
  showTimestamp: boolean;
  onMarkAsRead?: () => void;
}

export const Message: React.FC<MessageProps> = ({
  message,
  isOwn,
  showAvatar,
  showTimestamp,
  onMarkAsRead,
}) => {
  const [showActions, setShowActions] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const messageRef = useRef<HTMLDivElement>(null);

  // Intersection observer to mark message as read when it comes into view
  useEffect(() => {
    if (!onMarkAsRead || isOwn) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            onMarkAsRead();
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    if (messageRef.current) {
      observer.observe(messageRef.current);
    }

    return () => {
      if (messageRef.current) {
        observer.unobserve(messageRef.current);
      }
    };
  }, [onMarkAsRead, isOwn]);

  const handleActionClick = (action: string) => {
    console.log(`Action clicked: ${action}`, message.id);
    setShowActions(false);
  };

  const handleReactionClick = async (emoji: string) => {
    try {
      await messageAPI.addReaction(message.id, emoji);
      console.log(`Reaction added: ${emoji}`, message.id);
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
    setShowReactions(false);
  };

  const formatMessageTime = (timestamp: Date | string) => {
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) {
        return 'Now'; // Fallback for invalid timestamps
      }
      return format(date, 'h:mm a');
    } catch (error) {
      console.warn('Error formatting message time:', error, timestamp);
      return 'Now'; // Fallback on error
    }
  };

  const getMessageBubbleStyle = () => {
    if (isOwn) {
      return 'bg-purple-500 text-white';
    }
    return 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white';
  };

  const getMessageAlignment = () => {
    return isOwn ? 'justify-end' : 'justify-start';
  };

  return (
    <div ref={messageRef} className={`flex ${getMessageAlignment()} group`}>
      <div className={`flex items-end space-x-2 max-w-xs lg:max-w-md ${isOwn ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        {showAvatar && !isOwn &&  (
          <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm font-medium">
              {message.sender.name.charAt(0)}
            </span>
          </div>
        )}

        {/* Message Content */}
        <div className="flex flex-col">
          {/* Sender Name (for group chats) */}
          {!isOwn && showAvatar && (
            <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 px-1">
              {message.sender.name}
            </span>
          )}

          {/* Message Bubble */}
          <div className="relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.02 }}
              className={ ` relative px-4 py-2 rounded-2xl ${getMessageBubbleStyle()} ${
                isOwn ? 'rounded-br-md' : 'rounded-bl-md'
              }`}
            >
              {/* Message Text */}
              <p className="text-sm leading-relaxed break-words">
                {message.content}
                {message.isEdited && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 italic">
                    (edited)
                  </span>
                )}
              </p>

          
               {/* Message Actions Button */}
               <button
                onClick={() => setShowActions(!showActions)}
                className={`mx-2 absolute top-1 ${isOwn ? '-left-12' : '-right-12'} opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full`}
              >
                <MoreVertical className="w-4 h-4 text-gray-500" />
              </button>

              {/* Reaction Button */}
              <button
                onClick={() => setShowReactions(!showReactions)}
                className={`mx-2 absolute top-1 ${isOwn ? '-left-8' : '-right-8'} opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full`}
              >
                <Smile className="w-4 h-4 text-gray-500" />
              </button>
         
            </motion.div>

            {/* Message Actions Menu */}
            {showActions && (
              <MessageActions
                message={message}
                
                isOwn={isOwn}
                onAction={handleActionClick}
                onClose={() => setShowActions(false)}
                position={isOwn ? 'right' : 'left'}
              />
            )}

            {/* Reactions Menu */}
            {showReactions && (
              <MessageReactions
                message={message}
                onReaction={handleReactionClick}
                onClose={() => setShowReactions(false)}
                position={isOwn ? 'right' : 'left'}
              />
            )}
          </div>

          {/* Timestamp and Read Receipts */}
          {showTimestamp && (
            <div className={`flex items-center space-x-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formatMessageTime(message.timestamp)}
              </span>
              
              {/* Read Receipts */}
              {isOwn && message.readBy && message.readBy.length > 0 && (
                <div className="flex items-center space-x-1">
                  <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Read by {message.readBy.length}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Message Reactions */}
          {message.reactions && message.reactions.length > 0 && (
            <div className={`flex flex-wrap gap-1 mt-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
              {message.reactions.map((reaction, index) => (
                <motion.div
                  key={reaction.id || `reaction-${index}`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex items-center space-x-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-full px-2 py-1 text-xs cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleReactionClick(reaction.emoji)}
                >
                  <span>{reaction.emoji}</span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {reaction.user?.name || 'User'}
                  </span>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Spacer for own messages */}
        {isOwn && <div className="w-8"></div>}
      </div>
    </div>
  );
};
