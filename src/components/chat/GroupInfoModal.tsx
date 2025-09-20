import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Users, Settings, UserPlus, UserMinus, Crown, Shield } from 'lucide-react';
import { Button } from '@heroui/button';
import { Input } from '@heroui/input';
import { Switch } from '@heroui/switch';
import { ChatRoom, User } from '@/types/chat';
import { useAuth } from '@/contexts/AuthContext';
import { chatAPI, userAPI } from '@/services/api';

const groupSettingsSchema = z.object({
  name: z.string().min(1, 'Group name is required'),
  description: z.string().optional(),
  allowMembersToInvite: z.boolean(),
  allowMembersToEditGroup: z.boolean(),
  allowMembersToDeleteMessages: z.boolean(),
  muteNotifications: z.boolean(),
});

interface GroupInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: ChatRoom;
  onGroupUpdated: (group: ChatRoom) => void;
}

export const GroupInfoModal: React.FC<GroupInfoModalProps> = ({
  isOpen,
  onClose,
  group,
  onGroupUpdated,
}) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(groupSettingsSchema),
  });

  // Check if current user is admin
  const isAdmin = group.participants?.find(p => 
    (p.userId || p.user?.id || p.user?._id) === (user?.id || user?._id)
  )?.role === 'admin';

  // Initialize form with group data
  useEffect(() => {
    if (isOpen && group) {
      setValue('name', group.name || '');
      setValue('description', group.description || '');
      setValue('allowMembersToInvite', group.settings?.allowMembersToInvite || false);
      setValue('allowMembersToEditGroup', group.settings?.allowMembersToEditGroup || false);
      setValue('allowMembersToDeleteMessages', group.settings?.allowMembersToDeleteMessages || false);
      setValue('muteNotifications', group.settings?.muteNotifications || false);
    }
  }, [isOpen, group, setValue]);

  // Search users for adding members
  useEffect(() => {
    if (!showAddMember || !searchQuery.trim() || searchQuery.length < 2) {
      setUsers([]);
      return;
    }

    const searchUsers = async () => {
      try {
        setLoadingUsers(true);
        const searchResults = await userAPI.searchUsers(searchQuery);
        // Filter out users who are already in the group
        const existingUserIds = group.participants?.map(p => p.userId || p.user?.id || p.user?._id) || [];
        const filteredUsers = searchResults.filter(u => 
          !existingUserIds.includes(u.id || u._id) && 
          (u.id || u._id) !== (user?.id || user?._id)
        );
        setUsers(filteredUsers);
      } catch (err) {
        console.error('Error searching users:', err);
      } finally {
        setLoadingUsers(false);
      }
    };

    const debounceTimer = setTimeout(searchUsers, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, showAddMember, group.participants, user?.id]);

  const onSubmit = async (data: any) => {
    if (!isAdmin) return;

    setIsLoading(true);
    try {
      const updatedGroup = await chatAPI.updateGroupSettings(group.id || group._id, {
        name: data.name,
        description: data.description,
        settings: {
          allowMembersToInvite: data.allowMembersToInvite,
          allowMembersToEditGroup: data.allowMembersToEditGroup,
          allowMembersToDeleteMessages: data.allowMembersToDeleteMessages,
          muteNotifications: data.muteNotifications,
        },
      });
      onGroupUpdated(updatedGroup);
      onClose();
    } catch (error) {
      console.error('Error updating group:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddMember = async (userId: string) => {
    try {
      const updatedGroup = await chatAPI.addParticipant(group.id || group._id, userId);
      onGroupUpdated(updatedGroup);
      setShowAddMember(false);
      setSearchQuery('');
      setUsers([]);
    } catch (error) {
      console.error('Error adding member:', error);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!isAdmin) return;
    
    try {
      const updatedGroup = await chatAPI.removeParticipant(group.id || group._id, userId);
      onGroupUpdated(updatedGroup);
    } catch (error) {
      console.error('Error removing member:', error);
    }
  };

  const handleLeaveGroup = async () => {
    try {
      await chatAPI.leaveGroup(group.id || group._id);
      onClose();
    } catch (error) {
      console.error('Error leaving group:', error);
    }
  };

  const handleClose = () => {
    reset();
    setShowAddMember(false);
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
                    Group Info
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {group.name}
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

            <div className="flex flex-col h-full">
              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Group Settings */}
                {isAdmin && (
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                        label="Description"
                        placeholder="Enter group description"
                        variant="bordered"
                        classNames={{
                          input: "text-sm",
                          inputWrapper: "border-gray-300 dark:border-gray-600",
                        }}
                      />
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                        Group Settings
                      </h3>
                      <div className="space-y-2">
                        <Switch
                          {...register('allowMembersToInvite')}
                          size="sm"
                        >
                          Allow members to invite others
                        </Switch>
                        <Switch
                          {...register('allowMembersToEditGroup')}
                          size="sm"
                        >
                          Allow members to edit group info
                        </Switch>
                        <Switch
                          {...register('allowMembersToDeleteMessages')}
                          size="sm"
                        >
                          Allow members to delete messages
                        </Switch>
                        <Switch
                          {...register('muteNotifications')}
                          size="sm"
                        >
                          Mute notifications
                        </Switch>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        color="primary"
                        className="bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                        isLoading={isLoading}
                      >
                        Save Changes
                      </Button>
                    </div>
                  </form>
                )}

                {/* Members List */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                      Members ({group.participants?.length || 0})
                    </h3>
                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="light"
                        onPress={() => setShowAddMember(!showAddMember)}
                      >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Add Member
                      </Button>
                    )}
                  </div>

                  {/* Add Member Search */}
                  {showAddMember && (
                    <div className="mb-4 space-y-2">
                      <Input
                        placeholder="Search users..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        variant="bordered"
                        size="sm"
                      />
                      {loadingUsers && (
                        <div className="text-center py-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-500 mx-auto"></div>
                        </div>
                      )}
                      {users.length > 0 && (
                        <div className="space-y-1">
                          {users.map((user) => (
                            <div
                              key={user.id || user._id}
                              className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded-lg"
                            >
                              <div className="flex items-center space-x-2">
                                <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-xs">
                                    {user.name.charAt(0)}
                                  </span>
                                </div>
                                <span className="text-sm">{user.name}</span>
                              </div>
                              <Button
                                size="sm"
                                color="primary"
                                onPress={() => handleAddMember(user.id || user._id)}
                              >
                                Add
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Members List */}
                  <div className="space-y-2">
                    {group.participants?.map((participant) => {
                      const participantUser = participant.user;
                      const isCurrentUser = (participantUser?.id || participantUser?._id) === (user?.id || user?._id);
                      const isParticipantAdmin = participant.role === 'admin';
                      
                      return (
                        <div
                          key={participant.id || participantUser?.id}
                          className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                              <span className="text-white text-sm">
                                {participantUser?.name?.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium">
                                  {participantUser?.name}
                                </span>
                                {isParticipantAdmin && (
                                  <Crown className="w-4 h-4 text-yellow-500" />
                                )}
                                {isCurrentUser && (
                                  <span className="text-xs text-gray-500">(You)</span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500">
                                {participantUser?.email}
                              </p>
                            </div>
                          </div>
                          {isAdmin && !isCurrentUser && (
                            <Button
                              size="sm"
                              color="danger"
                              variant="light"
                              onPress={() => handleRemoveMember(participantUser?.id || participantUser?._id)}
                            >
                              <UserMinus className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Leave Group */}
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <Button
                    color="danger"
                    variant="light"
                    onPress={handleLeaveGroup}
                    className="w-full"
                  >
                    Leave Group
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
