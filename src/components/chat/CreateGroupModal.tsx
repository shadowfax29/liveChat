import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Search, UserPlus, Users } from 'lucide-react';
import { Button } from '@heroui/button';
import { Input } from '@heroui/input';
import { useSocket } from '@/contexts/SocketContext';
import { useAuth } from '@/contexts/AuthContext';
import { User } from '@/types/chat';
import { userAPI, chatAPI } from '@/services/api';

const createGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required'),
  description: z.string().optional(),
});

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { createGroup } = useSocket();
  const { user } = useAuth();
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(createGroupSchema),
  });

  // Load users when modal opens
  useEffect(() => {
    const loadUsers = async () => {
      if (!isOpen || !user) return;
      
      try {
        setLoadingUsers(true);
        const suggestions = await userAPI.getUserSuggestions(50);
        setUsers(suggestions);
      } catch (err) {
        console.error('Error loading users:', err);
      } finally {
        setLoadingUsers(false);
      }
    };

    if (isOpen) {
      loadUsers();
    }
  }, [isOpen, user?.id]); // Only depend on user ID

  // Search users when query changes
  useEffect(() => {
    if (!isOpen) return;

    const searchUsers = async () => {
      if (!searchQuery.trim() || searchQuery.length < 2) {
        // Reset to suggestions when no search query
        try {
          const suggestions = await userAPI.getUserSuggestions(50);
          setUsers(suggestions);
        } catch (err) {
          console.error('Error loading users:', err);
        }
        return;
      }

      try {
        const searchResults = await userAPI.searchUsers(searchQuery);
        setUsers(searchResults);
      } catch (err) {
        console.error('Error searching users:', err);
      }
    };

    const debounceTimer = setTimeout(searchUsers, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, isOpen]);

  const filteredUsers = users.filter(
    (searchUser) =>
      searchUser.id !== user?.id && // Exclude current user
      !selectedUsers.find((selected) => selected.id === searchUser.id) // Exclude already selected
  );

  const handleUserSelect = (user: User) => {
    setSelectedUsers((prev) => [...prev, user]);
  };

  const handleUserRemove = (userId: string) => {
    setSelectedUsers((prev) => prev.filter((user) => user.id !== userId));
  };

  const onSubmit = async (data: { name: string; description?: string }) => {
    if (selectedUsers.length === 0) {
      return;
    }

    setIsLoading(true);
    try {
      const participantIds = selectedUsers.map((user) => user.id);
      
      // Use API to create group
      await chatAPI.createGroupChat(data.name, data.description || '', participantIds);
      
      // Also use socket for real-time updates
      createGroup(data.name, data.description || '', participantIds);
      
      // Reset form and close modal
      reset();
      setSelectedUsers([]);
      setSearchQuery('');
      onClose();
    } catch (error) {
      console.error('Error creating group:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    setSelectedUsers([]);
    setSearchQuery('');
    setUsers([]);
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
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Create Group
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Start a new group conversation
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col h-full">
              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 py-20 space-y-6 max-h-[70vh]">
                {/* Group Details */}
                <div className="space-y-4">
                  <div>
                    <Input
                      {...register('name')}
                      label="Group Name"
                      placeholder="Enter group name"
                      variant="bordered"
                      isInvalid={!!errors.name}
                      errorMessage={errors.name?.message}
                      classNames={{
                        input: "text-sm",
                        inputWrapper: "border-gray-300 dark:border-gray-600",
                      }}
                    />
                  </div>
                  <div>
                    <Input
                      {...register('description')}
                      label="Description (Optional)"
                      placeholder="Enter group description"
                      variant="bordered"
                      classNames={{
                        input: "text-sm",
                        inputWrapper: "border-gray-300 dark:border-gray-600",
                      }}
                    />
                  </div>
                </div>

                {/* Selected Users */}
                {selectedUsers.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                      Selected Members ({selectedUsers.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedUsers.map((user) => (
                        <motion.div
                          key={user.id}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex items-center space-x-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-3 py-2 rounded-full"
                        >
                          <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs font-medium">
                              {user.name.charAt(0)}
                            </span>
                          </div>
                          <span className="text-sm font-medium">{user.name}</span>
                          <button
                            type="button"
                            onClick={() => handleUserRemove(user.id)}
                            className="text-purple-500 hover:text-purple-700 dark:hover:text-purple-200"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* User Search */}
                <div>
                  <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                    Add Members
                  </h3>
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search users..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      variant="bordered"
                      classNames={{
                        input: "text-sm",
                        inputWrapper: "border-gray-300 dark:border-gray-600",
                      }}
                    />
                  </div>

                  {/* User List */}
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {loadingUsers ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500"></div>
                      </div>
                    ) : filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => (
                        <motion.div
                          key={user.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                              <span className="text-white font-medium">
                                {user.name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                                {user.name}
                              </h4>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {user.email}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUserSelect(user)}
                            className="p-2 text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-colors"
                          >
                            <UserPlus className="w-4 h-4" />
                          </button>
                        </motion.div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-gray-500 dark:text-gray-400">
                          {searchQuery ? 'No users found' : 'No users available'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 sticky bottom-0 z-10">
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
      disabled={selectedUsers.length === 0 || isLoading}
    >
      Create Group
    </Button>
  </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
