import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, MessageCircle, Users, User } from 'lucide-react';
import { Input } from '@heroui/input';
import { ChatMessage, User as UserType, Group } from '@/types/chat';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

import { userAPI, messageAPI, chatAPI } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({
    messages: [] as ChatMessage[],
    users: [] as UserType[],
    groups: [] as Group[],
    total: 0,
  });
  const [activeTab, setActiveTab] = useState<'all' | 'messages' | 'users' | 'groups'>('all');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery.trim() || searchQuery.length < 2) {
        setSearchResults({
          messages: [],
          users: [],
          groups: [],
          total: 0,
        });
        return;
      }

      setIsLoading(true);
      try {
        // Search users
        const users = await userAPI.searchUsers(searchQuery);
        
        // Search groups (get all chats and filter groups)
        const allChats = await chatAPI.getChats();
        const groups = allChats.filter(chat => 
          chat.type === 'group' && 
          chat.name?.toLowerCase().includes(searchQuery.toLowerCase())
        );

        // Search messages (if API is implemented)
        let messages: ChatMessage[] = [];
        try {
          messages = await messageAPI.searchMessages(searchQuery);
        } catch (err) {
          console.log('Message search not implemented yet');
        }

        const results = {
          messages,
          users,
          groups,
          total: messages.length + users.length + groups.length,
        };

        setSearchResults(results);
      } catch (err) {
        console.error('Search error:', err);
        setSearchResults({
          messages: [],
          users: [],
          groups: [],
          total: 0,
        });
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(performSearch, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const handleResultClick = async (type: string, item: any) => {
    try {
      if (type === 'user') {
        // Create or navigate to direct chat
        await chatAPI.createDirectChat(item.id);
      } else if (type === 'group') {
        // Navigate to group chat (item is already a chat)
        console.log('Navigate to group:', item.id);
      } else if (type === 'message') {
        // Navigate to chat containing the message
        console.log('Navigate to message:', item.chatId);
      }
      onClose();
    } catch (err) {
      console.error('Error handling result click:', err);
    }
  };

  const renderMessageResult = (message: ChatMessage) => (
    <motion.div
      key={message.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
      onClick={() => handleResultClick('message', message)}
    >
      <div className="flex items-start space-x-3">
        <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
          <MessageCircle className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">
              {message.sender.name}
            </h4>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {message.timestamp.toLocaleDateString()}
            </span>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
            {message.content}
          </p>
        </div>
      </div>
    </motion.div>
  );

  const renderUserResult = (user: UserType) => (
    <motion.div
      key={user.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
      onClick={() => handleResultClick('user', user)}
    >
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
          <span className="text-white font-medium">
            {user.name.charAt(0)}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900 dark:text-white">
            {user.name}
          </h4>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {user.email}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
            {user.status}
          </p>
        </div>
        <User className="w-4 h-4 text-gray-400" />
      </div>
    </motion.div>
  );

  const renderGroupResult = (group: Group) => (
    <motion.div
      key={group.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
      onClick={() => handleResultClick('group', group)}
    >
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
          <Users className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900 dark:text-white">
            {group.name}
          </h4>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {group.description}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {group.participants.length} members
          </p>
        </div>
        <Users className="w-4 h-4 text-gray-400" />
      </div>
    </motion.div>
  );

  const tabs = [
    { id: 'all', label: 'All', count: searchResults.total },
    { id: 'messages', label: 'Messages', count: searchResults.messages.length },
    { id: 'users', label: 'Users', count: searchResults.users.length },
    { id: 'groups', label: 'Groups', count: searchResults.groups.length },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Search
                </h2>
                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  placeholder="Search messages, users, or groups..."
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
            </div>

            {/* Tabs */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex space-x-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span className="w-5 h-5 bg-purple-500 text-white text-xs rounded-full flex items-center justify-center">
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto max-h-96">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
                </div>
              ) : searchQuery.trim() ? (
                <div>
                  {activeTab === 'all' && (
                    <div>
                      {searchResults.messages.length > 0 && (
                        <div>
                          <h3 className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700">
                            Messages
                          </h3>
                          {searchResults.messages.map(renderMessageResult)}
                        </div>
                      )}
                      {searchResults.users.length > 0 && (
                        <div>
                          <h3 className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700">
                            Users
                          </h3>
                          {searchResults.users.map(renderUserResult)}
                        </div>
                      )}
                      {searchResults.groups.length > 0 && (
                        <div>
                          <h3 className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700">
                            Groups
                          </h3>
                          {searchResults.groups.map(renderGroupResult)}
                        </div>
                      )}
                    </div>
                  )}
                  {activeTab === 'messages' && searchResults.messages.map(renderMessageResult)}
                  {activeTab === 'users' && searchResults.users.map(renderUserResult)}
                  {activeTab === 'groups' && searchResults.groups.map(renderGroupResult)}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Search className="w-12 h-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Search for anything
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Find messages, users, or groups by typing in the search box above
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
