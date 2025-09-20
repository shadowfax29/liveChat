import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send } from 'lucide-react';
import { Button } from '@heroui/button';
import { Textarea } from '@heroui/input';
import { ChatMessage } from '@/types/chat';
import { messageAPI } from '@/services/api';

const editMessageSchema = z.object({
  content: z.string().min(1, 'Message content is required').max(2000, 'Message is too long'),
});

interface EditMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: ChatMessage;
  onMessageEdited: (message: ChatMessage) => void;
}

export const EditMessageModal: React.FC<EditMessageModalProps> = ({
  isOpen,
  onClose,
  message,
  onMessageEdited,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm({
    resolver: zodResolver(editMessageSchema),
  });

  // Set initial value when modal opens
  useEffect(() => {
    if (isOpen && message) {
      setValue('content', message.content);
    }
  }, [isOpen, message, setValue]);

  const onSubmit = async (data: { content: string }) => {
    if (data.content.trim() === message.content.trim()) {
      onClose();
      return;
    }

    setIsLoading(true);
    try {
      const updatedMessage = await messageAPI.editMessage(message.id, data.content);
      onMessageEdited(updatedMessage);
      onClose();
    } catch (error) {
      console.error('Error editing message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Edit Message
              </h3>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-4">
              <div className="space-y-4">
                <div>
                  <Textarea
                    {...register('content')}
                    placeholder="Edit your message..."
                    variant="bordered"
                    isInvalid={!!errors.content}
                    errorMessage={errors.content?.message}
                    classNames={{
                      input: "text-sm resize-none",
                      inputWrapper: "border-gray-300 dark:border-gray-600",
                    }}
                    minRows={3}
                    maxRows={6}
                  />
                </div>

                <div className="flex items-center justify-end space-x-3">
                  <Button
                    type="button"
                    variant="light"
                    onPress={handleClose}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    color="primary"
                    className="bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                    isLoading={isLoading}
                    disabled={isLoading}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
