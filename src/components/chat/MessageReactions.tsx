import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChatMessage } from '@/types/chat';
import { messageAPI } from '@/services/api';

interface MessageReactionsProps {
  message: ChatMessage;
  onReaction: (emoji: string) => void;
  onClose: () => void;
  position: 'left' | 'right';
}

const commonReactions = ['👍', '❤️', '😂', '😮', '😢', '😡', '🎉', '👏'];

export const MessageReactions: React.FC<MessageReactionsProps> = ({
  message,
  onReaction,
  onClose,
  position,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [onClose]);

  const handleReactionClick = async (emoji: string) => {
    try {
      await messageAPI.addReaction(message.id, emoji);
      onReaction(emoji);
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
    onClose(); // close immediately after selecting
  };

  const getPositionClasses = () => {
    return position === 'left' ? 'left-0' : 'right-0';
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.8, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8, y: 10 }}
      className={`absolute top-0 ${getPositionClasses()} z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 w-[150px]`}
    >
      <div className="grid grid-cols-4 gap-2">
        {commonReactions.map((emoji) => (
          <button
            key={emoji}
            onClick={() => handleReactionClick(emoji)}
            className="w-8 h-8 flex items-center justify-center text-lg hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            {emoji}
          </button>
        ))}
      </div>
    </motion.div>
  );
};
