import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Reply, Edit, Forward, Trash2, Copy, Pin } from 'lucide-react';
import { ChatMessage } from '@/types/chat';
import { EditMessageModal } from './EditMessageModal';
import { messageAPI } from '@/services/api';

interface MessageActionsProps {
  message: ChatMessage;
  isOwn: boolean;
  onAction: (action: string) => void;
  onClose: () => void;
  position: 'left' | 'right';
}

const actions = [
  { id: 'reply', label: 'Reply', icon: Reply, color: 'text-blue-600' },
  { id: 'copy', label: 'Copy', icon: Copy, color: 'text-gray-600' },
  { id: 'edit', label: 'Edit', icon: Edit, color: 'text-green-600' },
  { id: 'forward', label: 'Forward', icon: Forward, color: 'text-purple-600' },
  { id: 'pin', label: 'Pin', icon: Pin, color: 'text-orange-600' },
  { id: 'delete', label: 'Delete', icon: Trash2, color: 'text-red-600' },
];

export const MessageActions: React.FC<MessageActionsProps> = ({
  message,
  isOwn,
  onAction,
  onClose,
  position,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const handleActionClick = async (actionId: string) => {
    if (actionId === 'edit') {
      setShowEditModal(true);
      return;
    }
    
    if (actionId === 'delete') {
      try {
        await messageAPI.deleteMessage(message.id);
        onAction(actionId);
      } catch (error) {
        console.error('Error deleting message:', error);
      }
    }
    
    onAction(actionId);
    onClose(); // close immediately after choosing an action
  };

  const handleMessageEdited = (editedMessage: ChatMessage) => {
    onAction('edit');
    onClose();
  };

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

  const getPositionClasses = () => {
    return position === 'left' ? 'left-0' : 'right-0';
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.8, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8, y: 10 }}
      className={`absolute top-0 ${getPositionClasses()} z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-48`}
    >
      {actions.map((action) => {
        const Icon = action.icon;

        // Don't show edit/delete for messages that aren't owned by current user
        if ((action.id === 'edit' || action.id === 'delete') && !isOwn) {
          return null;
        }

        return (
          <button
            key={action.id}
            onClick={() => handleActionClick(action.id)}
            className="w-full flex items-center space-x-3 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <Icon className={`w-4 h-4 ${action.color}`} />
            <span className="text-gray-900 dark:text-white">{action.label}</span>
          </button>
        );
      })}
      
      {/* Edit Message Modal */}
      <EditMessageModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        message={message}
        onMessageEdited={handleMessageEdited}
      />
    </motion.div>
  );
};
