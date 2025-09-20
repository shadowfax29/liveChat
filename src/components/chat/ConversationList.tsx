import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { Check, CheckCheck, MoreVertical, MessageCircle } from 'lucide-react';
import { ChatRoom, User, TabType } from '@/types/chat';
import { useAuth } from '@/contexts/AuthContext';
import { chatAPI, userAPI } from '@/services/api';

interface ConversationListProps {
  type: TabType;
  searchQuery: string;
  onChatSelect: (chatId: string | null) => void;
}

export const ConversationList: React.FC<ConversationListProps> = ({
  type,
  searchQuery,
  onChatSelect,
}) => {
  const { user } = useAuth();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ChatRoom[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);

  // Refresh contacts function
  const refreshContacts = useCallback(async () => {
    if (type !== 'contacts') return;
    
    try {
      setLoading(true);
      const suggestions = await userAPI.getUserSuggestions(20, true); // Force refresh
      setUsers(suggestions);
    } catch (err) {
      console.error('Error refreshing contacts:', err);
      setError('Failed to refresh contacts');
    } finally {
      setLoading(false);
    }
  }, [type]);

  // Load conversations
  useEffect(() => {
    const loadConversations = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        setError(null);
        
        let chatType: 'direct' | 'group' | undefined;
        if (type === 'direct') chatType = 'direct';
        if (type === 'groups') chatType = 'group';
        
        const chats = await chatAPI.getChats(chatType);
        console.log('Loaded conversations:', chats);
        console.log('Chat type filter:', chatType);
        setConversations(chats);
      } catch (err) {
        console.error('Error loading conversations:', err);
        setError('Failed to load conversations');
        setConversations([]);
      } finally {
        setLoading(false);
      }
    };

    loadConversations();
  }, [type, user?.id]);

  // Load users for contacts tab or search
  useEffect(() => {
    const loadUsers = async () => {
      if (!user || loadingRef.current) return;
      
      try {
        loadingRef.current = true;
        
        if (type === 'contacts') {
          // Load user suggestions for contacts tab
          console.log('Loading user suggestions for contacts tab');
          const suggestions = await userAPI.getUserSuggestions(20);
          console.log('User suggestions loaded:', suggestions);
          console.log('Number of suggestions:', suggestions.length);
          setUsers(suggestions);
        } else if (searchQuery && searchQuery.length >= 2) {
          // Search users when typing
          console.log('Searching users with query:', searchQuery);
          const searchResults = await userAPI.searchUsers(searchQuery);
          setUsers(searchResults);
        } else {
          setUsers([]);
        }
      } catch (err) {
        console.error('Error loading users:', err);
        setUsers([]);
      } finally {
        loadingRef.current = false;
      }
    };

    // Add debounce for search queries to prevent too many API calls
    if (searchQuery && searchQuery.length >= 2) {
      const debounceTimer = setTimeout(loadUsers, 300);
      return () => clearTimeout(debounceTimer);
    } else if (type === 'contacts') {
      loadUsers();
    } else {
      setUsers([]);
    }
  }, [type, searchQuery, user?.id]); // Use user.id instead of user object

  const filteredConversations = conversations.filter((chat) => {
    if (type === 'contacts') return false; // Will show users instead
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        chat.name?.toLowerCase().includes(query) ||
        chat.participants?.some(p => 
          p.user?.name?.toLowerCase().includes(query) ||
          p.user?.email?.toLowerCase().includes(query)
        ) ||
        chat.lastMessage?.content?.toLowerCase().includes(query)
      );
    }
    
    return true;
  });

  const filteredUsers = users.filter((searchUser) => {
    // Exclude current user - check both id and _id fields
    const searchUserId = searchUser.id || searchUser._id;
    const currentUserId = user?.id || user?._id;
    console.log('Filtering user:', searchUser, 'Current user ID:', currentUserId, 'Search user ID:', searchUserId, 'Match:', searchUserId === currentUserId);
    return searchUserId !== currentUserId;
  });

  // Debug logging
  console.log('Users array:', users);
  console.log('Filtered users:', filteredUsers);
  console.log('Current user:', user);
  console.log('Conversations:', conversations);
  console.log('Filtered conversations:', filteredConversations);
  console.log('Current type:', type);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500';
      case 'away':
        return 'bg-yellow-500';
      case 'offline':
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  const getLastSeenText = (lastSeen?: Date) => {
    if (!lastSeen) return '';
    try {
      return formatDistanceToNow(new Date(lastSeen), { addSuffix: true });
    } catch (error) {
      console.warn('Invalid date for lastSeen:', lastSeen);
      return '';
    }
  };

  const renderConversationItem = (chat: ChatRoom) => {
    // Handle different user ID field structures
    const currentUserId = user?.id || user?._id;
    const otherParticipant = chat.participants?.find(p => {
      const participantUserId = p.userId || p.user?.id || p.user?._id;
      return participantUserId !== currentUserId;
    });
    
    const displayName = chat.type === 'group' ? chat.name : otherParticipant?.user?.name;
    const displayAvatar = chat.type === 'group' ? chat.avatar : otherParticipant?.user?.avatar;
    const isSelected = selectedChat === (chat.id || chat._id);
    const chatKey = chat.id || chat._id || `chat-${Math.random()}`;
    const Captitalise=(name:string)=>{
      return name?.charAt(0).toUpperCase() + name?.slice(1);
    }
    const handleRead=async()=>{
      const Read = await chatAPI.markAsRead();
      
    }

    return (
      <motion.div
        key={chatKey}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        whileHover={{ backgroundColor: 'rgb(147 51 234 / 0.05)' }}
        className={`m-4 rounded-xl shadow-lg p-4 cursor-pointer border-b border-gray-100 dark:border-gray-700 ${
          isSelected ? ' dark:bg-purple-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
        }`}
        onClick={() => {
          const chatId = chat.id || chat._id;
          setSelectedChat(chatId);
          onChatSelect(chatId);
        }}
      >
        <div className="flex items-center space-x-3" onClick={handleRead}>
          <div className="relative">
            <div className="w-12 h-12 bg-purple-500 font-bold text-lg rounded-full flex items-center justify-center">
              <span className="text-white font-medium">
                {displayName?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
            {otherParticipant?.user.status === 'online' && (
              <div className={`absolute -bottom-1 -right-1 w-4 h-4 ${getStatusColor(otherParticipant.user.status)} rounded-full border-2 border-white dark:border-gray-800`}></div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h3 className=" font-medium  dark:text-white truncate">
                {Captitalise(displayName)}
              </h3>
              <div className="flex items-center space-x-2">
                {chat.lastMessage && chat.lastMessage.timestamp && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDistanceToNow(new Date(chat.lastMessage.timestamp), { addSuffix: true })}
                  </span>
                )}
                {chat.unreadCount > 0 && (
                  <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {chat.unreadCount}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between mt-1">
              <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                {chat.lastMessage?.content || 'No messages yet'}
              </p>
              <div className="flex items-center space-x-1">
                {chat.lastMessage?.readBy && chat.lastMessage.readBy.length > 0 && (
                  <CheckCheck className="w-4 h-4 text-blue-500" />
                )}
                {chat.lastMessage && !chat.lastMessage.readBy?.length && (
                  <Check className="w-4 h-4 text-gray-400" />
                )}
              </div>
            </div>

            {otherParticipant?.user.status === 'offline' && otherParticipant.user.lastSeen && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Last seen {getLastSeenText(otherParticipant.user.lastSeen)}
              </p>
            )}
          </div>

          
        </div>
      </motion.div>
    );
  };

  const handleStartChat = useCallback(async (userId: string) => {
    try {
      console.log('Creating direct chat with user:', userId);
      const chat = await chatAPI.createDirectChat(userId);
      console.log('Chat created successfully:', chat);
      
      // Use the correct ID field
      const chatId = chat.id || chat._id;
      setSelectedChat(chatId);
      onChatSelect(chatId);
      
      // Refresh conversations to show the new chat
      const chats = await chatAPI.getChats();
      setConversations(chats);
    } catch (err) {
      console.error('Error creating chat:', err);
      setError('Failed to create chat. Please try again.');
    }
  }, [onChatSelect]);

  const renderUserItem = (contactUser: User) => (
    <motion.div
      key={contactUser._id}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="p-4 cursor-pointer border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
    >
      <div className="flex items-center space-x-3">
        <div className="relative">
          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
            <span className="text-white font-medium">
              {contactUser.name.charAt(0)}
            </span>
          </div>
          <div className={`absolute -bottom-1 -right-1 w-4 h-4 ${getStatusColor(contactUser.status)} rounded-full border-2 border-white dark:border-gray-800`}></div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-gray-900 dark:text-white">
            {contactUser.name}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {contactUser.email}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
            {contactUser.status}
          </p>
        </div>

        <button 
          onClick={() => handleStartChat(contactUser._id)}
          className="px-3 py-1 text-xs bg-purple-500 hover:bg-purple-600 text-white rounded-full"
        >
          Chat
        </button>
      </div>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <p className="text-red-500 dark:text-red-400 mb-2">Error loading data</p>
        <p className="text-gray-500 dark:text-gray-400 text-sm">{error}</p>
      </div>
    );
  }

  if (type === 'contacts') {
    return (
      <div className="h-full overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-900 dark:text-white">
              {searchQuery ? 'Search Results' : 'Suggested Contacts'}
            </h3>
            {!searchQuery && (
              <button
                onClick={refreshContacts}
                className="text-xs text-purple-500 hover:text-purple-600 font-medium"
                disabled={loading}
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            )}
          </div>
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user, index) => renderUserItem(user))
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400">
                {searchQuery ? 'No users found' : 'No contacts available'}
              </p>
              {!searchQuery && (
                <button
                  onClick={refreshContacts}
                  className="mt-2 text-sm text-purple-500 hover:text-purple-600"
                  disabled={loading}
                >
                  Try refreshing
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      {filteredConversations.length > 0 ? (
        filteredConversations.map((chat, index) => renderConversationItem(chat))
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
            <MessageCircle className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No {type === 'direct' ? 'conversations' : 'groups'} found
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            {searchQuery 
              ? 'Try adjusting your search terms'
              : `Start a new ${type === 'direct' ? 'conversation' : 'group'} to get started`
            }
          </p>
        </div>
      )}
    </div>
  );
};
